// NEO AI — /jarvis: Mobile Chat + OpenJarvis Queue Monitor
import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Cpu, Clock, CheckCircle2, AlertCircle, Loader2, Mic, MicOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { sendToNeo } from "@/hooks/useChatApi";
import { useVoice } from "@/hooks/useVoice";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface ChatMsg { id: string; role: "user" | "neo" | "system"; content: string; ts: number; }
interface QueueItem { id: string; tarefa: string; status: string; prioridade: number; created_at: string; executado_em: string | null; }

const newId = () => crypto.randomUUID();
const fmt = (ts: string) => new Date(ts).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> = {
  pending:  { label: "PENDENTE",   color: "#FACC15", icon: Clock },
  syncing:  { label: "SINCRONIZ.", color: "#00E5FF", icon: Loader2 },
  executed: { label: "EXECUTADO",  color: "#00FF88", icon: CheckCircle2 },
  failed:   { label: "FALHOU",     color: "#FF4444", icon: AlertCircle },
};

export default function Jarvis() {
  const { user, loading } = useAuth();
  const [msgs, setMsgs] = useState<ChatMsg[]>([
    { id: newId(), role: "system", content: "NEO JARVIS ONLINE — Modo mobile ativo. Estou contigo onde estiveres.", ts: Date.now() },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [voiceActive, setVoiceActive] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  if (!loading && !user) return <Navigate to="/login" replace />;

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, thinking]);

  // Load & subscribe to openjarvis_queue
  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("openjarvis_queue")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);
      if (data) setQueue(data as QueueItem[]);
    };
    load();

    const channel = supabase
      .channel("jarvis-queue")
      .on("postgres_changes", { event: "*", schema: "public", table: "openjarvis_queue" }, () => load())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || thinking) return;
    setInput("");
    const userMsg: ChatMsg = { id: newId(), role: "user", content: text, ts: Date.now() };
    setMsgs((p) => [...p, userMsg]);
    setThinking(true);

    // Check if this is a local PC command → push to queue
    const localTriggers = [/abre /i, /fecha /i, /lança /i, /executa /i, /instala /i, /cria ficheiro/i, /no meu pc/i, /no pc/i];
    const isLocalCmd = localTriggers.some((r) => r.test(text));

    if (isLocalCmd) {
      await supabase.from("openjarvis_queue").insert({ tarefa: text, payload_local: { origem: "jarvis_mobile" }, status: "pending" });
      const reply = "Comando enviado para a fila do Edge. O teu daemon local irá executar assim que o PC estiver online.";
      setMsgs((p) => [...p, { id: newId(), role: "neo", content: reply, ts: Date.now() }]);
      voice.speak(reply);
      setThinking(false);
      return;
    }

    try {
      const data = await sendToNeo({ message: text });
      const reply = data.reply ?? "[sem resposta]";
      setMsgs((p) => [...p, { id: newId(), role: "neo", content: reply, ts: Date.now() }]);
      voice.speak(reply);
    } catch {
      toast.error("Falha na ligação ao Neo.");
    } finally {
      setThinking(false);
    }
  };

  const voice = useVoice({
    onTranscript: (text) => { setVoiceActive(false); send(text); },
    onError: (err) => { setVoiceActive(false); toast.error(err); },
  });

  const handleVoiceStart = () => { setVoiceActive(true); voice.startListening(); };
  const handleVoiceStop = () => { setVoiceActive(false); voice.stopListening(); };

  const addToQueue = async () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    await supabase.from("openjarvis_queue").insert({ tarefa: text, payload_local: {}, status: "pending" });
    toast.success("Adicionado à fila do Edge");
  };

  const pendingCount = queue.filter((q) => q.status === "pending").length;

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-background scanlines" data-farda="neo">
      {/* Header */}
      <div className="hud-card m-2 mb-0 px-4 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-primary" />
          <span className="hud-card-title">NEO JARVIS</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowQueue(!showQueue)}
            className="relative neo-mono text-[10px] uppercase tracking-widest text-primary/80 hover:text-primary transition"
          >
            EDGE QUEUE
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-3 h-3.5 w-3.5 rounded-full bg-yellow-400 flex items-center justify-center text-[8px] font-bold text-black">
                {pendingCount}
              </span>
            )}
          </button>
          <span className="status-dot status-on" />
        </div>
      </div>

      {/* Queue panel */}
      <AnimatePresence>
        {showQueue && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mx-2 overflow-hidden"
          >
            <div className="hud-card p-3 mt-2 space-y-2 max-h-48 overflow-y-auto neo-scroll">
              <p className="hud-card-title text-[9px] mb-2">OPENJARVIS EDGE QUEUE</p>
              {queue.length === 0 && (
                <p className="neo-mono text-[11px] text-muted-foreground">Fila vazia.</p>
              )}
              {queue.map((item) => {
                const cfg = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.pending;
                const Icon = cfg.icon;
                return (
                  <div key={item.id} className="flex items-start gap-2 border-l-2 pl-2" style={{ borderColor: cfg.color + "55" }}>
                    <Icon className="h-3 w-3 mt-0.5 shrink-0" style={{ color: cfg.color }} />
                    <div className="flex-1 min-w-0">
                      <p className="neo-mono text-[10px] uppercase tracking-wider" style={{ color: cfg.color }}>{cfg.label}</p>
                      <p className="text-[12px] text-foreground/85 truncate">{item.tarefa}</p>
                      <p className="neo-mono text-[9px] text-muted-foreground">{fmt(item.created_at)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto neo-scroll px-3 py-3 space-y-3 min-h-0">
        {msgs.map((m, i) => (
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.02 }}
          >
            {m.role === "system" && (
              <div className="text-center">
                <span className="neo-mono text-[10px] uppercase tracking-widest text-yellow-400/70">» {m.content}</span>
              </div>
            )}
            {m.role === "user" && (
              <div className="flex justify-end">
                <div className="max-w-[80%] hud-card px-3 py-2 ml-auto">
                  <p className="text-[13px] text-foreground/90">{m.content}</p>
                  <p className="neo-mono text-[9px] text-muted-foreground mt-1 text-right">
                    {new Date(m.ts).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            )}
            {m.role === "neo" && (
              <div className="flex justify-start">
                <div className="max-w-[85%]">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="h-5 w-5 rounded-sm border border-primary/60 flex items-center justify-center neo-mono text-[9px] font-bold text-primary">N</div>
                    <span className="neo-mono text-[10px] uppercase tracking-widest text-primary/80">NEO</span>
                  </div>
                  <div className="hud-card px-3 py-2 neo-prose text-[13px]">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        ))}

        {thinking && (
          <div className="flex justify-start">
            <div className="hud-card px-4 py-3 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-thinking" />
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-thinking" style={{ animationDelay: "0.15s" }} />
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-thinking" style={{ animationDelay: "0.3s" }} />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="hud-card m-2 mt-0 px-3 py-2 flex items-end gap-2 shrink-0">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder="Fala com o Neo..."
          rows={1}
          className="flex-1 bg-transparent outline-none neo-mono text-[13px] text-foreground placeholder:text-muted-foreground/50 resize-none max-h-32 overflow-y-auto neo-scroll py-1"
          style={{ fieldSizing: "content" } as React.CSSProperties}
          disabled={thinking}
        />
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Voice button */}
          <button
            onMouseDown={handleVoiceStart}
            onMouseUp={handleVoiceStop}
            onTouchStart={(e) => { e.preventDefault(); handleVoiceStart(); }}
            onTouchEnd={(e) => { e.preventDefault(); handleVoiceStop(); }}
            disabled={thinking}
            className="h-8 w-8 rounded border flex items-center justify-center transition-all disabled:opacity-30"
            style={{
              borderColor: voiceActive ? "#00FF88" : "#00E5FF44",
              background: voiceActive ? "rgba(0,255,136,0.15)" : "rgba(0,229,255,0.05)",
            }}
          >
            {voiceActive ? <Mic className="h-3.5 w-3.5 text-green-400 animate-pulse" /> : <MicOff className="h-3.5 w-3.5 text-primary/60" />}
          </button>
          {/* Queue button */}
          <button
            onClick={addToQueue}
            disabled={!input.trim() || thinking}
            title="Enviar para fila Edge (execução local)"
            className="h-8 px-2 rounded border border-yellow-400/30 hover:border-yellow-400/60 hover:bg-yellow-400/10 text-yellow-400/70 hover:text-yellow-400 disabled:opacity-30 disabled:cursor-not-allowed transition neo-mono text-[9px] uppercase"
          >
            EDGE
          </button>
          {/* Send button */}
          <button
            onClick={() => send()}
            disabled={!input.trim() || thinking}
            className="h-8 w-8 rounded border border-primary/30 hover:border-primary hover:bg-primary/10 text-primary disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center justify-center"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
