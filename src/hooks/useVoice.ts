// NEO AI — Voice Hook: Groq Whisper STT + ElevenLabs TTS
// Mobile fix: instância persistente de Audio desbloqueada no user gesture
import { useRef, useState, useCallback, useEffect } from 'react';

export type VoiceState = 'idle' | 'listening' | 'processing';

// Micro-silêncio em base64 — WAV válido de 0.01s
// Usado para desbloquear o motor de áudio no exato momento do toque (user gesture)
const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAAQA';

interface UseVoiceOptions {
  onTranscript: (text: string) => void;
  onError?: (err: string) => void;
}

export function useVoice({ onTranscript, onError }: UseVoiceOptions) {
  const [state, setState] = useState<VoiceState>('idle');
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // ── INSTÂNCIA PERSISTENTE ──────────────────────────────────────────────────
  // Criada UMA VEZ no mount. O browser mobile valida-a no primeiro gesto físico
  // e mantém o "trust" para todos os .play() assíncronos subsequentes.
  const audioRef = useRef<HTMLAudioElement>(new Audio());

  useEffect(() => {
    const audio = audioRef.current;
    audio.preload = 'auto';
    // Cleanup ao desmontar
    return () => {
      audio.pause();
      audio.src = '';
    };
  }, []);

  // ── DESBLOQUEAR NO CLIQUE ─────────────────────────────────────────────────
  // Chamado sincronamente dentro do handler do toque físico (onMouseDown / onTouchStart).
  // O browser detecta que .play() foi invocado diretamente dentro do gesto
  // e autoriza este elemento de áudio para reprodução futura (mesmo assíncrona).
  const unlockAudio = useCallback(() => {
    const audio = audioRef.current;
    const prevSrc = audio.src;
    audio.src = SILENT_WAV;
    audio.play().catch(() => {
      // Safari pode rejeitar mesmo o silêncio na primeira vez — é normal,
      // o que importa é que a tentativa regista o "trust" no browser engine.
    }).finally(() => {
      // Restaura o src para não interferir com o próximo play real
      audio.src = prevSrc || '';
    });
  }, []);

  const startListening = useCallback(async () => {
    if (state !== 'idle') return;

    // ── DESBLOQUEAR AQUI ── ainda estamos dentro do evento síncrono do toque
    unlockAudio();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Safari iOS não suporta audio/webm — fallback para audio/mp4
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';

      const mr = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setState('processing');

        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        const form = new FormData();
        form.append('file', blob, mimeType === 'audio/mp4' ? 'audio.mp4' : 'audio.webm');
        form.append('model', 'whisper-large-v3');
        form.append('language', 'pt');
        form.append('response_format', 'json');

        try {
          const res = await fetch('/api/voice', { method: 'POST', body: form });
          const data = await res.json();
          if (data.text?.trim()) onTranscript(data.text.trim());
          else onError?.('Não percebi. Tenta outra vez.');
        } catch {
          onError?.('Erro na transcrição.');
        } finally {
          setState('idle');
        }
      };

      mediaRef.current = mr;
      mr.start();
      setState('listening');
    } catch {
      onError?.('Microfone não autorizado.');
      setState('idle');
    }
  }, [state, onTranscript, onError, unlockAudio]);

  const stopListening = useCallback(() => {
    if (mediaRef.current?.state === 'recording') {
      mediaRef.current.stop();
    }
  }, []);

  const speak = useCallback(async (text: string) => {
    // Para qualquer reprodução em curso
    audioRef.current.pause();

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      if (!res.ok) throw new Error('TTS failed');
      const contentType = res.headers.get('Content-Type') || '';

      if (contentType.includes('audio')) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);

        // ── INJEÇÃO NA INSTÂNCIA EXISTENTE ────────────────────────────────
        // Não criamos um new Audio(). Reutilizamos audioRef.current que o
        // browser já validou no gesto físico anterior. É este o truque central
        // para o autoplay funcionar em mobile sem user gesture repetido.
        const audio = audioRef.current;
        audio.src = url;
        audio.onended = () => URL.revokeObjectURL(url);
        await audio.play();
      } else {
        // Fallback: ElevenLabs não configurado → browser TTS
        const data = await res.json();
        if (data.fallback) {
          _browserTTS(text);
        }
      }
    } catch {
      // Último recurso: browser TTS (não precisa de user gesture no mesmo frame)
      _browserTTS(text);
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel();
    audioRef.current.pause();
  }, []);

  return { state, startListening, stopListening, speak, stopSpeaking };
}

function _browserTTS(text: string) {
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = 'pt-PT';
  utt.rate = 0.95;
  utt.pitch = 0.9;
  window.speechSynthesis.speak(utt);
}
