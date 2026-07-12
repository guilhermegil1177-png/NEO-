import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { ExternalLink } from "lucide-react";

interface Agent {
  id: string;
  nome: string;
  tipo: string | null;
  status_link: string | null;
}

export const AgentsPanel = () => {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("neo_bots")
        .select("id, nome, tipo, status_link")
        .order("created_at", { ascending: false });
      if (!cancelled) {
        setAgents((data as Agent[] | null) ?? []);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="hud-card relative px-4 py-3"
    >
      <span className="hud-corner hud-corner-tl" />
      <span className="hud-corner hud-corner-tr" />
      <span className="hud-corner hud-corner-bl" />
      <span className="hud-corner hud-corner-br" />
      <div className="flex items-center justify-between mb-2">
        <h3 className="hud-card-title">ACTIVE AGENTS</h3>
        <span className="neo-mono text-[9px] uppercase tracking-widest text-muted-foreground">
          {agents.length}
        </span>
      </div>
      <ul className="space-y-1.5 max-h-[200px] overflow-y-auto neo-scroll">
        {loading && (
          <li className="neo-mono text-[10px] text-muted-foreground">Sincronizando...</li>
        )}
        {!loading && agents.length === 0 && (
          <li className="neo-mono text-[10px] text-muted-foreground">Sem agentes ativos.</li>
        )}
        {agents.map((a) => {
          const online = a.status_link?.includes("🟢") || a.status_link === "online";
          return (
            <li key={a.id} className="flex items-stretch gap-1">
              <div className="flex-1 flex items-center gap-2 px-2 py-1.5 rounded border border-primary/15 hover:border-primary/40 hover:bg-primary/5 transition-colors">
                <span className={`status-dot ${online ? "status-on" : "status-off"}`} />
                <span className="neo-mono text-[11px] font-medium uppercase tracking-wider text-foreground/90 truncate flex-1">
                  {a.nome.replace(/\s+/g, "_")}
                </span>
              </div>
              <a
                href={`/m/${a.id}`}
                target="_blank"
                rel="noreferrer"
                className="px-2 flex items-center justify-center rounded border border-primary/15 hover:border-primary/50 hover:bg-primary/10 text-muted-foreground hover:text-primary transition"
                title="Abrir Mirror"
              >
                <ExternalLink className="h-3 w-3" />
              </a>
            </li>
          );
        })}
      </ul>
    </motion.section>
  );
};