// NEO AI — Command Center v3: mobile-first, nuvem de pensamento em vez de orb 3D
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { LogOut, Send, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ThoughtCloud, type OrbState } from "./ThoughtCloud";
import { SystemStatusCard } from "./SystemStatusCard";
import { NeuralVaultCard } from "./NeuralVaultCard";
import { MirrorLinksCard } from "./MirrorLinksCard";
import { ActiveAgentsCard, type Agent } from "./ActiveAgentsCard";
import { TerminalLog, type LogEntry } from "./TerminalLog";
import { sendToNeo } from "@/hooks/useChatApi";
import { useVoice } from "@/hooks/useVoice";

const newId = () => crypto.randomUUID();

export const CommandCenter = () => {
  const { signOut, user } = useAuth();
  const [activeAgent, setActiveAgent] = useState<Agent | null>(null);
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [input, setInput] = useState("");
  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [bootContext, setBootContext] = useState<string>("");
  const [now, setNow] = useState(new Date());
  const [voiceActive, setVoiceActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Boot: load cognitive profile
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("perfil_cognitivo")
        .select("traço, valor")
        .order("created_at", { ascending: false })
        .limit(20);
      if (cancelled) return;
      if (!data?.length) {
        setEntries([{ id: newId(), role: "system", content: "NEO CORE ONLINE — Cofre Neural sincronizado.", ts: Date.now() }]);
        return;
      }
      const dump = (data as Array<Record<string, string | null>>)
        .reverse()
        .map((m) => `• [${m["traço"] ?? "geral"}] ${m["valor"] ?? ""}`)
        .join("\n");
      setBootContext(`[BOOT NEURAL]\n${dump}`);
      setEntries([{ id: newId(), role: "system", content: `NEO CORE ONLINE — ${data.length} fragmentos de ADN carregados.`, ts: Date.now() }]);
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (entries.length === 0) return;
    if (activeAgent) {
      setEntries((prev) => [...prev, { id: newId(), role: "system", content: `CONTEXTO TROCADO → AGENTE: ${activeAgent.nome.toUpperCase()}`, ts: Date.now() }]);
    } else {
      setEntries((prev) => [...prev, { id: newId(), role: "system", content: "CONTEXTO RESTAURADO → NEO_CORE (MESTRE)", ts: Date.now() }]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAgent?.id]);

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || orbState === "thinking") return;
    setInput("");
    setEntries((p) => [...p, { id: newId(), role: "user", content: text, ts: Date.now() }]);
    setOrbState("thinking");
    try {
      const data = await sendToNeo({
        message: text,
        linkId: activeAgent?.id,
        bootContext: activeAgent ? undefined : bootContext || undefined,
      });
      const reply = data.reply ?? "[sem resposta]";
      setOrbState("speaking");
      setEntries((p) => [...p, { id: newId(), role: "neo", content: reply, ts: Date.now() }]);
      voice.speak(reply).finally(() => setOrbState("idle"));
    } catch (error) {
      console.error("Falha Neural:", error);
      toast.error("Erro na matriz neural.");
      setOrbState("idle");
    }
  };

  const voice = useVoice({
    onTranscript: (text) => {
      setVoiceActive(false);
      setOrbState("thinking");
      send(text);
    },
    onError: (err) => {
      setVoiceActive(false);
      setOrbState("idle");
      toast.error(err);
    },
  });

  const handleVoiceStart = () => {
    if (orbState !== "idle") return;
    setVoiceActive(true);
    setOrbState("listening");
    voice.startListening();
  };

  const handleVoiceStop = () => {
    voice.stopListening();
    setVoiceActive(false);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { e.preventDefault(); send(); }
  };

  const ctxLabel = useMemo(
    () => (activeAgent ? `CTX: ${activeAgent.nome.toUpperCase()}` : "AWAITING COMMAND..."),
    [activeAgent]
  );

  const clock = now.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();

  return (
    // pb-24 no mobile para não ficar por baixo da bottom nav fixa do AppShell
    <div className="min-h-[100dvh] w-full px-3 sm:px-4 md:px-6 py-3 md:py-6 pb-24 md:pb-6 scanlines">
      {/* ── Header ── compacto no mobile, sem elementos que só cabem em telas largas */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="hud-card mb-3 md:mb-6 px-3 md:px-4 py-2 md:py-2.5 flex items-center justify-between"
      >
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          <div className="h-6 w-6 shrink-0 rounded-sm border border-primary/60 flex items-center justify-center neo-mono text-[10px] font-bold text-primary glow-text">N</div>
          <h1 className="hud-card-title text-[11px] md:text-[12px] truncate">NEO · COMMAND CENTER</h1>
        </div>
        <div className="flex items-center gap-2 md:gap-5 shrink-0">
          <span className="neo-mono text-[11px] text-foreground/80">{clock}</span>
          <span className="neo-mono text-[10px] text-muted-foreground hidden md:inline">{date}</span>
          <span className="neo-mono text-[10px] uppercase tracking-widest text-primary glow-text hidden lg:inline">
            {user?.email?.split("@")[0] ?? "MESTRE"}
          </span>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary" onClick={signOut} aria-label="Logout">
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </motion.header>

      {/*
        Layout mobile-first:
        - Mobile (1 coluna): Nuvem de Pensamento → Input → Terminal → Agentes → Vault/System (scroll natural)
        - Desktop (12 colunas): 3 (status/mirror) | 6 (cloud/terminal/input) | 3 (vault/agentes)
        Isto resolve a "dashboard confusa": no mobile deixa de haver 3 colunas espremidas
        e passa a ser um fluxo vertical único com prioridade para a interação (chat).
      */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4">
        {/* Nuvem de pensamento — primeiro elemento em qualquer tamanho de ecrã */}
        <div className="md:col-span-6 md:order-2 md:col-start-4 flex flex-col gap-3 md:gap-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="hud-card relative flex flex-col"
          >
            <span className="hud-corner hud-corner-tl" />
            <span className="hud-corner hud-corner-tr" />
            <span className="hud-corner hud-corner-bl" />
            <span className="hud-corner hud-corner-br" />
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-primary/10">
              <span className="hud-card-title">NUVEM DE PENSAMENTO</span>
              <span className="neo-mono text-[9px] md:text-[10px] uppercase tracking-widest text-primary/80">
                {orbState === "thinking" ? "● A PROCESSAR" : orbState === "listening" ? "● A OUVIR" : orbState === "speaking" ? "● TX" : "● IDLE"}
              </span>
            </div>
            <div className="h-[260px] sm:h-[300px] md:h-[340px] p-2">
              <ThoughtCloud
                state={orbState}
                label={activeAgent ? activeAgent.nome.split(" ")[0].toUpperCase().slice(0, 4) : "NEO"}
                context={ctxLabel}
                onVoiceStart={handleVoiceStart}
                onVoiceStop={handleVoiceStop}
                voiceActive={voiceActive}
              />
            </div>
          </motion.div>

          {/* Input — logo depois da nuvem, sempre visível sem scroll no mobile */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
            className="hud-card relative px-3 py-2 flex items-center gap-2"
          >
            <span className="hud-corner hud-corner-tl" />
            <span className="hud-corner hud-corner-tr" />
            <span className="hud-corner hud-corner-bl" />
            <span className="hud-corner hud-corner-br" />
            <span className="neo-mono text-[11px] md:text-[12px] text-primary glow-text shrink-0 hidden sm:inline">
              {activeAgent ? `${activeAgent.nome.split(" ")[0].toLowerCase()}@neo` : "mestre@neo"}:~$
            </span>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder="fala com o Neo..."
              className="flex-1 bg-transparent outline-none neo-mono text-[13px] text-foreground placeholder:text-muted-foreground/50 min-w-0"
              autoFocus
            />
            <button
              onClick={() => send()}
              disabled={!input.trim() || orbState === "thinking"}
              className="p-2 rounded border border-primary/30 hover:border-primary hover:bg-primary/10 text-primary disabled:opacity-30 disabled:cursor-not-allowed transition shrink-0"
              aria-label="Enviar"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </motion.div>

          {/* Terminal — altura fluida em vez de altura fixa em pixels (era 220px fixo, cortava no mobile) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="hud-card relative flex flex-col h-[240px] md:h-[260px]"
          >
            <span className="hud-corner hud-corner-tl" />
            <span className="hud-corner hud-corner-tr" />
            <span className="hud-corner hud-corner-bl" />
            <span className="hud-corner hud-corner-br" />
            <div className="hud-card-header">
              <h3 className="hud-card-title">TERMINAL LOG</h3>
              {activeAgent && (
                <button onClick={() => setActiveAgent(null)} className="flex items-center gap-1 neo-mono text-[10px] uppercase tracking-widest text-yellow-400/80 hover:text-primary transition">
                  <X className="h-3 w-3" /> RESET CTX
                </button>
              )}
            </div>
            <div className="flex-1 min-h-0">
              <TerminalLog entries={entries} thinking={orbState === "thinking"} />
            </div>
          </motion.div>
        </div>

        {/* Coluna esquerda no desktop: estado do sistema — no mobile vem depois do chat, colapsado por padrão */}
        <div className="md:col-span-3 md:order-1 md:col-start-1 flex flex-col gap-3 md:gap-4">
          <SystemStatusCard />
          <MirrorLinksCard />
        </div>

        {/* Coluna direita no desktop: memória + agentes — no mobile vem no fim */}
        <div className="md:col-span-3 md:order-3 flex flex-col gap-3 md:gap-4">
          <NeuralVaultCard />
          <ActiveAgentsCard activeAgentId={activeAgent?.id ?? null} onSelect={setActiveAgent} />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between neo-mono text-[9px] uppercase tracking-[0.3em] text-muted-foreground/60 px-1">
        <span>NEO_OS // v2.1 KERNEL</span>
        <span className="hidden md:inline">WHISPER · ELEVEN · GROQ · RUFLO</span>
        <span className="animate-flicker">● LIVE</span>
      </div>
    </div>
  );
};
