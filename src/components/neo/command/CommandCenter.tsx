import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { LogOut, Send, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { NeoOrb, type OrbState } from "./NeoOrb";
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
      // Speak the reply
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
    <div className="min-h-[100dvh] w-full px-3 md:px-6 py-4 md:py-6 scanlines">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="hud-card mb-4 md:mb-6 px-4 py-2.5 flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="h-6 w-6 rounded-sm border border-primary/60 flex items-center justify-center neo-mono text-[10px] font-bold text-primary glow-text">N</div>
          <h1 className="hud-card-title text-[12px]">NEO · COMMAND CENTER</h1>
        </div>
        <div className="flex items-center gap-3 md:gap-5">
          <span className="neo-mono text-[11px] text-foreground/80 hidden sm:inline">{clock}</span>
          <span className="neo-mono text-[10px] text-muted-foreground hidden md:inline">{date}</span>
          <span className="neo-mono text-[10px] uppercase tracking-widest text-primary glow-text hidden lg:inline">
            {user?.email?.split("@")[0] ?? "MESTRE"}
          </span>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary" onClick={signOut} aria-label="Logout">
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </motion.header>

      <div className="grid grid-cols-12 gap-3 md:gap-4">
        <div className="col-span-12 md:col-span-3 flex flex-col gap-3 md:gap-4 order-2 md:order-1">
          <SystemStatusCard />
          <MirrorLinksCard />
        </div>

        <div className="col-span-12 md:col-span-6 flex flex-col gap-3 md:gap-4 order-1 md:order-2">
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="hud-card relative flex flex-col items-center justify-center"
            style={{ minHeight: 380 }}
          >
            <span className="hud-corner hud-corner-tl" />
            <span className="hud-corner hud-corner-tr" />
            <span className="hud-corner hud-corner-bl" />
            <span className="hud-corner hud-corner-br" />
            <div className="absolute top-3 left-4 hud-card-title">COMMAND CENTER</div>
            <div className="absolute top-3 right-4 neo-mono text-[10px] uppercase tracking-widest text-primary/80">
              {orbState === "thinking" ? "● PROCESSING" : orbState === "listening" ? "● LISTENING" : orbState === "speaking" ? "● TX" : "● IDLE"}
            </div>
            <NeoOrb
              state={orbState}
              label={activeAgent ? activeAgent.nome.split(" ")[0].toUpperCase().slice(0, 4) : "NEO"}
              context={ctxLabel}
              onVoiceStart={handleVoiceStart}
              onVoiceStop={handleVoiceStop}
              voiceActive={voiceActive}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="hud-card relative"
            style={{ height: 220 }}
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
            <div className="h-[calc(100%-38px)]">
              <TerminalLog entries={entries} thinking={orbState === "thinking"} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="hud-card relative px-3 py-2 flex items-center gap-2"
          >
            <span className="hud-corner hud-corner-tl" />
            <span className="hud-corner hud-corner-tr" />
            <span className="hud-corner hud-corner-bl" />
            <span className="hud-corner hud-corner-br" />
            <span className="neo-mono text-[12px] text-primary glow-text shrink-0">
              {activeAgent ? `${activeAgent.nome.split(" ")[0].toLowerCase()}@neo` : "mestre@neo"}:~$
            </span>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder="type command or hold mic to speak..."
              className="flex-1 bg-transparent outline-none neo-mono text-[13px] text-foreground placeholder:text-muted-foreground/50"
              autoFocus
            />
            <button
              onClick={() => send()}
              disabled={!input.trim() || orbState === "thinking"}
              className="p-1.5 rounded border border-primary/30 hover:border-primary hover:bg-primary/10 text-primary disabled:opacity-30 disabled:cursor-not-allowed transition"
              aria-label="Enviar"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        </div>

        <div className="col-span-12 md:col-span-3 flex flex-col gap-3 md:gap-4 order-3">
          <NeuralVaultCard />
          <ActiveAgentsCard activeAgentId={activeAgent?.id ?? null} onSelect={setActiveAgent} />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between neo-mono text-[9px] uppercase tracking-[0.3em] text-muted-foreground/60 px-1">
        <span>NEO_OS // v2.0 KERNEL</span>
        <span className="hidden md:inline">WHISPER · ELEVEN · GROQ · RUFLO</span>
        <span className="animate-flicker">● LIVE</span>
      </div>
    </div>
  );
};
