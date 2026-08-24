import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Mic, Send, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ThoughtCloud } from "@/components/neo/command/ThoughtCloud";
import { ChatMessage, type NeoMessage } from "@/components/neo/ChatMessage";
import { ThinkingIndicator } from "@/components/neo/ThinkingIndicator";
import { toast } from "sonner";
import { sendToNeo } from "@/hooks/useChatApi";
import { useChatScroll } from "@/hooks/useChatScroll";

interface BotData {
  id: string;
  nome: string;
  tipo: string;
  config_especifica: Record<string, unknown>;
  ui_theme: Record<string, unknown>;
}

export const Mirror = () => {
  const { bot_id } = useParams();
  const [botData, setBotData] = useState<BotData | null>(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<NeoMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [orbState, setOrbState] = useState<"idle" | "thinking" | "speaking">("idle");
  const scrollRef = useChatScroll<HTMLDivElement>([messages, sending]);

  useEffect(() => {
    document.documentElement.setAttribute("data-farda", "neo");
    if (!bot_id) return;
    (async () => {
      const { data } = await supabase
        .from("neo_bots")
        .select("*")
        .eq("id", bot_id)
        .single();
      if (data) {
        setBotData(data as BotData);
        setMessages([{
          id: crypto.randomUUID(),
          role: "assistant",
          content: `Sou ${data.nome}. Em escuta.`,
        }]);
      }
      setLoading(false);
    })();
  }, [bot_id]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setMessages((m) => [...m, { id: crypto.randomUUID(), role: "user", content: text }]);
    setInput("");
    setSending(true);
    setOrbState("thinking");
    try {
      const data = await sendToNeo({ message: text, linkId: bot_id });
      setOrbState("speaking");
      setMessages((m) => [...m, { id: crypto.randomUUID(), role: "assistant", content: data.reply }]);
      setTimeout(() => setOrbState("idle"), 800);
    } catch {
      toast.error("Erro na matriz.");
      setOrbState("idle");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[100dvh] w-full bg-background flex items-center justify-center">
        <div className="neo-mono text-xs uppercase tracking-[0.4em] text-primary glow-text animate-pulse">
          SYNC NEURAL...
        </div>
      </div>
    );
  }
  if (!botData) {
    return (
      <div className="h-[100dvh] w-full bg-background flex items-center justify-center">
        <div className="neo-mono text-xs uppercase tracking-[0.4em] text-destructive">
          PROJEÇÃO INEXISTENTE
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-background scanlines overflow-hidden">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="hud-card relative mx-3 mt-3 px-4 py-2 flex items-center justify-between"
      >
        <span className="hud-corner hud-corner-tl" />
        <span className="hud-corner hud-corner-tr" />
        <span className="hud-corner hud-corner-bl" />
        <span className="hud-corner hud-corner-br" />
        <span className="hud-card-title text-[11px]">MIRROR · {botData.tipo?.toUpperCase() ?? "AGENT"}</span>
        <div className="flex items-center gap-2">
          <span className="status-dot status-on" />
          <span className="neo-mono text-[10px] uppercase tracking-widest text-primary glow-text">ONLINE</span>
        </div>
      </motion.header>

      <div className="flex-shrink-0 flex items-center justify-center py-3">
        <div className="w-[260px] h-[260px] md:w-[320px] md:h-[320px]">
          <ThoughtCloud state={orbState} label={(botData.nome || "AGENT").slice(0, 8).toUpperCase()} context={
            orbState === "thinking" ? "PROCESSING..." :
            orbState === "speaking" ? "TRANSMITTING..." :
            "AWAITING COMMAND..."
          } />
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto neo-scroll px-3 pb-2">
        <div className="mx-auto max-w-2xl space-y-3">
          {messages.length === 1 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="hud-card relative px-4 py-3"
            >
              <span className="hud-corner hud-corner-tl" />
              <span className="hud-corner hud-corner-tr" />
              <span className="hud-corner hud-corner-bl" />
              <span className="hud-corner hud-corner-br" />
              <div className="flex items-center gap-2 mb-1 text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hud-card-title">PROJEÇÃO ATIVA</span>
              </div>
              <p className="neo-prose text-[13px]">{messages[0].content}</p>
            </motion.div>
          )}
          {messages.length > 1 && messages.map((m) => <ChatMessage key={m.id} message={m} />)}
          {sending && <ThinkingIndicator />}
        </div>
      </div>

      <div className="px-3 pb-4 pt-2">
        <div className="hud-card relative mx-auto max-w-2xl flex items-center gap-2 px-3 py-2">
          <span className="hud-corner hud-corner-tl" />
          <span className="hud-corner hud-corner-tr" />
          <span className="hud-corner hud-corner-bl" />
          <span className="hud-corner hud-corner-br" />
          <span className="neo-mono text-primary glow-text text-[12px] pl-1 select-none">{">"}</span>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") send(); }}
            placeholder="Dita o teu comando..."
            className="flex-1 bg-transparent neo-mono text-[12px] text-foreground placeholder:text-muted-foreground/60 outline-none px-1 py-1"
          />
          <button
            onClick={() => { setRecording(r => !r); toast.message("Microfone (em breve)"); }}
            className={[
              "h-8 w-8 flex items-center justify-center rounded-full border transition-all",
              recording
                ? "border-primary bg-primary/20 text-primary shadow-[0_0_12px_hsl(var(--primary)/0.6)] animate-pulse"
                : "border-primary/30 text-primary/70 hover:border-primary hover:text-primary",
            ].join(" ")}
          >
            <Mic className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={send}
            disabled={!input.trim() || sending}
            className="h-8 w-8 flex items-center justify-center rounded-full border border-primary/30 text-primary/70 hover:border-primary hover:text-primary hover:bg-primary/10 disabled:opacity-40 transition-all"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
