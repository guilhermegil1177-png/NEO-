import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Gauge } from "./Gauge";

interface Counters {
  neural: number;     // perfil_cognitivo
  vault: number;      // memoria_neural
  agents: number;     // neo_bots
  agentsOnline: number;
}

export const SystemStatusPanel = () => {
  const [c, setC] = useState<Counters>({ neural: 0, vault: 0, agents: 0, agentsOnline: 0 });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [perfil, vault, bots] = await Promise.all([
        supabase.from("perfil_cognitivo").select("id", { count: "exact", head: true }),
        supabase.from("memoria_neural").select("id", { count: "exact", head: true }),
        supabase.from("neo_bots").select("id, status_link"),
      ]);
      if (cancelled) return;
      const botRows = (bots.data ?? []) as Array<{ status_link: string | null }>;
      const online = botRows.filter((b) => b.status_link?.includes("🟢")).length;
      setC({
        neural: perfil.count ?? 0,
        vault: vault.count ?? 0,
        agents: botRows.length,
        agentsOnline: online,
      });
    })();
    return () => { cancelled = true; };
  }, []);

  // Map raw counts to gauge percentages (cap at sane limits)
  const neuralPct = Math.min(100, (c.neural / 30) * 100);
  const vaultPct = Math.min(100, (c.vault / 50) * 100);
  const agentsPct = c.agents === 0 ? 0 : (c.agentsOnline / c.agents) * 100;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
      className="hud-card relative px-4 py-3"
    >
      <span className="hud-corner hud-corner-tl" />
      <span className="hud-corner hud-corner-tr" />
      <span className="hud-corner hud-corner-bl" />
      <span className="hud-corner hud-corner-br" />
      <div className="flex items-center justify-between mb-2">
        <h3 className="hud-card-title">SYSTEM STATUS</h3>
        <span className="status-dot status-on" />
      </div>
      <div className="flex items-end justify-around gap-1">
        <Gauge label="NEURAL" value={neuralPct} display={String(c.neural)} />
        <Gauge label="VAULT" value={vaultPct} display={String(c.vault)} />
        <Gauge label="AGENTS" value={agentsPct} display={`${c.agentsOnline}/${c.agents}`} />
      </div>
    </motion.section>
  );
};
