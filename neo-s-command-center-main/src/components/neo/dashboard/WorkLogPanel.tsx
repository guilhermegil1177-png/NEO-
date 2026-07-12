import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight } from "lucide-react";

const WEEK = ["S", "T", "Q", "Q", "S", "S", "D"];

function ymd(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const WorkLogPanel = () => {
  const { user } = useAuth();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [days, setDays] = useState<Set<string>>(new Set());

  const load = async () => {
    if (!user) return;
    const start = ymd(cursor);
    const end = ymd(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0));
    const { data } = await supabase
      .from("work_log_days")
      .select("log_date")
      .eq("user_id", user.id)
      .gte("log_date", start)
      .lte("log_date", end);
    setDays(new Set((data ?? []).map((r: any) => r.log_date)));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [user?.id, cursor]);

  const toggle = async (date: string) => {
    if (!user) return;
    const has = days.has(date);
    if (has) {
      const { error } = await supabase
        .from("work_log_days")
        .delete()
        .eq("user_id", user.id)
        .eq("log_date", date);
      if (error) return toast.error("Falha ao remover");
      setDays((s) => { const n = new Set(s); n.delete(date); return n; });
    } else {
      const { error } = await supabase
        .from("work_log_days")
        .insert({ user_id: user.id, log_date: date });
      if (error) return toast.error("Falha ao gravar");
      setDays((s) => new Set(s).add(date));
    }
  };

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7; // start Mon
  const totalDays = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);

  const monthlyCount = days.size;
  const monthLabel = cursor.toLocaleString("pt-PT", { month: "short", year: "2-digit" }).toUpperCase();

  return (
    <motion.section
      initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.6, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="hud-card relative px-4 py-3"
    >
      <span className="hud-corner hud-corner-tl" />
      <span className="hud-corner hud-corner-tr" />
      <span className="hud-corner hud-corner-bl" />
      <span className="hud-corner hud-corner-br" />
      <div className="flex items-center justify-between mb-2">
        <h3 className="hud-card-title">WORK LOG</h3>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="p-0.5 text-primary/70 hover:text-primary"
          ><ChevronLeft className="h-3 w-3" /></button>
          <span className="neo-mono text-[9px] uppercase tracking-widest text-muted-foreground">{monthLabel}</span>
          <button
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="p-0.5 text-primary/70 hover:text-primary"
          ><ChevronRight className="h-3 w-3" /></button>
        </div>
      </div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="neo-mono text-[10px] uppercase tracking-widest text-muted-foreground">MONTHLY DAYS</span>
        <span className="neo-mono text-[12px] font-bold text-primary glow-text">
          {String(monthlyCount).padStart(2, "0")} / {totalDays}
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {WEEK.map((w, i) => (
          <div key={i} className="neo-mono text-[8px] text-center text-muted-foreground/60 uppercase">{w}</div>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <div key={i} />;
          const date = ymd(new Date(year, month, d));
          const active = days.has(date);
          return (
            <button
              key={i}
              onClick={() => toggle(date)}
              className={[
                "aspect-square rounded text-[10px] neo-mono font-medium transition-all",
                active
                  ? "bg-primary/20 border border-primary/60 text-primary shadow-[0_0_8px_hsl(var(--primary)/0.5)]"
                  : "border border-primary/10 text-muted-foreground/70 hover:border-primary/40 hover:text-primary",
              ].join(" ")}
            >{d}</button>
          );
        })}
      </div>
    </motion.section>
  );
};