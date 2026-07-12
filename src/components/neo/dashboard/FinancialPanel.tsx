import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Plus, Save } from "lucide-react";
import { toast } from "sonner";

interface Snap {
  id: string;
  user_id: string;
  ref_month: string;
  saldo: number;
  meta: number;
}

// ── Config ──────────────────────────────────────────────────
// Change this value when the project goal changes — one place only.
const PROJECT_GOAL = 150_000;

const MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

const fmtEUR = (n: number) =>
  new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

export const FinancialPanel = () => {
  const { user } = useAuth();
  const [snaps, setSnaps] = useState<Snap[]>([]);
  const [editing, setEditing] = useState(false);
  const [saldoIn, setSaldoIn] = useState("");
  const [metaIn, setMetaIn] = useState("");

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("financial_snapshots")
      .select("*")
      .eq("user_id", user.id)
      .order("ref_month", { ascending: true })
      .limit(12);
    setSnaps(((data ?? []) as unknown) as Snap[]);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [user?.id]);

  const lastSaldo = snaps.length ? Number(snaps[snaps.length - 1].saldo) : 0;
  // Progress toward the project goal (not toward individual month meta)
  const goalPct = Math.min(100, Math.round((lastSaldo / PROJECT_GOAL) * 100));

  const chartData = snaps.map((s) => ({
    label: MONTHS[new Date(s.ref_month).getMonth()],
    saldo: Number(s.saldo),
    meta: Number(s.meta),
  }));

  const saveSnapshot = async () => {
    if (!user) return;
    const saldo = parseFloat(saldoIn.replace(",", "."));
    const meta = parseFloat(metaIn.replace(",", "."));
    if (isNaN(saldo) || isNaN(meta)) {
      toast.error("Valores inválidos");
      return;
    }
    const today = new Date();
    const refMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
    const { error } = await supabase
      .from("financial_snapshots")
      .upsert(
        { user_id: user.id, ref_month: refMonth, saldo, meta },
        { onConflict: "user_id,ref_month" }
      );
    if (error) {
      toast.error("Falha ao gravar");
      return;
    }
    toast.success("Snapshot gravado");
    setEditing(false);
    setSaldoIn("");
    setMetaIn("");
    await load();
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="hud-card relative px-4 py-3"
    >
      <span className="hud-corner hud-corner-tl" />
      <span className="hud-corner hud-corner-tr" />
      <span className="hud-corner hud-corner-bl" />
      <span className="hud-corner hud-corner-br" />

      <div className="flex items-center justify-between mb-2">
        <h3 className="hud-card-title">FINANCIAL OVERVIEW</h3>
        <div className="flex items-center gap-2">
          <span className="neo-mono text-[9px] uppercase tracking-widest text-muted-foreground">GOAL</span>
          <button
            onClick={() => setEditing((x) => !x)}
            className="p-1 rounded border border-primary/30 hover:bg-primary/10 text-primary transition"
            title="Adicionar snapshot"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="flex items-baseline justify-between mb-1">
        <span className="neo-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          PROJECT {fmtEUR(PROJECT_GOAL)}
        </span>
        <span className="neo-mono text-[11px] font-bold text-primary glow-text">{goalPct}%</span>
      </div>
      <div className="h-1 rounded-full bg-primary/10 overflow-hidden mb-2">
        <motion.div
          className="h-full bg-primary"
          style={{ boxShadow: "0 0 8px hsl(var(--primary))" }}
          initial={{ width: 0 }}
          animate={{ width: `${goalPct}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </div>
      <div className="flex justify-between neo-mono text-[10px] text-muted-foreground mb-2">
        <span className="text-primary/80">{fmtEUR(lastSaldo)}</span>
        <span>/ {fmtEUR(PROJECT_GOAL)}</span>
      </div>

      <div className="h-[110px] -mx-2">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center neo-mono text-[10px] text-muted-foreground">
            Sem dados. Carrega + para o primeiro snapshot.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="cyanFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="label"
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9, fontFamily: "JetBrains Mono" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis hide />
              <Tooltip
                contentStyle={{
                  background: "hsl(0 0% 4% / 0.95)",
                  border: "1px solid hsl(var(--primary) / 0.3)",
                  borderRadius: 4,
                  fontFamily: "JetBrains Mono",
                  fontSize: 11,
                }}
                labelStyle={{ color: "hsl(var(--primary))" }}
                formatter={(v: number) => fmtEUR(v)}
              />
              <Area
                type="monotone"
                dataKey="saldo"
                stroke="hsl(var(--primary))"
                strokeWidth={1.5}
                fill="url(#cyanFill)"
                style={{ filter: "drop-shadow(0 0 4px hsl(var(--primary) / 0.6))" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {editing && (
        <div className="mt-2 pt-2 border-t border-primary/15 grid grid-cols-2 gap-2">
          <input
            value={saldoIn}
            onChange={(e) => setSaldoIn(e.target.value)}
            placeholder="Saldo €"
            className="bg-black/40 border border-primary/30 rounded px-2 py-1 neo-mono text-[11px] text-foreground outline-none focus:border-primary"
          />
          <input
            value={metaIn}
            onChange={(e) => setMetaIn(e.target.value)}
            placeholder="Meta mensal €"
            className="bg-black/40 border border-primary/30 rounded px-2 py-1 neo-mono text-[11px] text-foreground outline-none focus:border-primary"
          />
          <button
            onClick={saveSnapshot}
            className="col-span-2 flex items-center justify-center gap-1 py-1.5 rounded border border-primary/40 bg-primary/10 hover:bg-primary/20 neo-mono text-[10px] uppercase tracking-widest text-primary transition"
          >
            <Save className="h-3 w-3" /> Gravar mês actual
          </button>
        </div>
      )}
    </motion.section>
  );
};
