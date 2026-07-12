import { useState } from "react";
import { motion } from "framer-motion";
import { Mic, Send } from "lucide-react";
import { toast } from "sonner";
import { sendToNeo } from "@/hooks/useChatApi";

interface Props {
  floating?: boolean;
}

/**
 * Floating chat input on the Dashboard.
 * Sends directly to /api/chat and shows the reply as a toast notification.
 * For a full conversation UI use ChatShell or CommandCenter instead.
 */
export const HudChatbox = ({ floating = true }: Props) => {
  const [value, setValue] = useState("");
  const [recording, setRecording] = useState(false);
  const [sending, setSending] = useState(false);

  const submit = async () => {
    const t = value.trim();
    if (!t || sending) return;
    setValue("");
    setSending(true);
    try {
      const data = await sendToNeo({ message: t });
      toast.message("Neo", { description: data.reply });
    } catch {
      toast.error("Erro na matriz.");
    } finally {
      setSending(false);
    }
  };

  const toggleMic = () => {
    setRecording((r) => !r);
    toast.message(recording ? "Microfone desligado" : "Microfone ativo (em breve)");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.5 }}
      className={[
        "hud-card relative flex items-center gap-2 px-3 py-2",
        floating ? "fixed left-1/2 -translate-x-1/2 bottom-4 w-[min(720px,92vw)] z-30" : "w-full",
      ].join(" ")}
    >
      <span className="hud-corner hud-corner-tl" />
      <span className="hud-corner hud-corner-tr" />
      <span className="hud-corner hud-corner-bl" />
      <span className="hud-corner hud-corner-br" />

      <span className="neo-mono text-primary glow-text text-[12px] pl-1 pr-1 select-none">{">"}</span>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
        placeholder="Type command or speak..."
        disabled={sending}
        className="flex-1 bg-transparent neo-mono text-[12px] text-foreground placeholder:text-muted-foreground/60 outline-none px-1 py-1 disabled:opacity-50"
      />
      <button
        onClick={toggleMic}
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
        onClick={submit}
        disabled={!value.trim() || sending}
        className="h-8 w-8 flex items-center justify-center rounded-full border border-primary/30 text-primary/70 hover:border-primary hover:text-primary hover:bg-primary/10 disabled:opacity-40 transition-all"
      >
        <Send className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  );
};
