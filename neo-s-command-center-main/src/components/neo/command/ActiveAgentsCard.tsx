import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { HudCard } from "./HudCard";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Agent {
  id: string;
  nome: string;
  tipo: string | null;
  status_link: string | null;
}

interface Props {
  activeAgentId: string | null;          // null = Mestre
  onSelect: (agent: Agent | null) => void;
}

export const ActiveAgentsCard = ({ activeAgentId, onSelect }: Props) => {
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
    <HudCard
      title="ACTIVE AGENTS"
      subtitle={activeAgentId ? "AGENT" : "MESTRE"}
      delay={0.35}
      bodyClassName="overflow-y-auto neo-scroll max-h-[280px]"
    >
      <ul className="space-y-1.5">
        {/* Mestre / NEO Core */}
        <li>
          <button
            onClick={() => onSelect(null)}
            className={cn(
              "w-full flex items-center gap-2 px-2 py-1.5 rounded border text-left transition-colors",
              activeAgentId === null
                ? "border-primary/60 bg-primary/10 shadow-[0_0_12px_hsl(var(--primary)/0.25)]"
                : "border-primary/15 hover:border-primary/40 hover:bg-primary/5"
            )}
          >
            <span className="status-dot status-on" />
            <span className="neo-mono text-[11px] font-semibold uppercase tracking-widest text-primary flex-1">
              NEO_CORE
            </span>
            <span className="neo-mono text-[9px] text-muted-foreground">PAI</span>
          </button>
        </li>

        {loading && (
          <li className="neo-mono text-[11px] text-muted-foreground px-2 py-1">
            Sincronizando agentes...
          </li>
        )}

        {agents.map((a) => {
          const isActive = activeAgentId === a.id;
          const online = a.status_link?.includes("🟢") || a.status_link === "online";
          return (
            <li key={a.id} className="flex items-stretch gap-1">
              <button
                onClick={() => onSelect(a)}
                className={cn(
                  "flex-1 flex items-center gap-2 px-2 py-1.5 rounded border text-left transition-colors",
                  isActive
                    ? "border-primary/60 bg-primary/10 shadow-[0_0_12px_hsl(var(--primary)/0.25)]"
                    : "border-primary/15 hover:border-primary/40 hover:bg-primary/5"
                )}
              >
                <span className={`status-dot ${online ? "status-on" : "status-off"}`} />
                <span className="neo-mono text-[11px] font-medium uppercase tracking-wider text-foreground/90 truncate">
                  {a.nome.replace(/\s+/g, "_")}
                </span>
              </button>
              <a
                href={`/m/${a.id}`}
                target="_blank"
                rel="noreferrer"
                className="px-2 flex items-center justify-center rounded border border-primary/15 hover:border-primary/50 hover:bg-primary/10 text-muted-foreground hover:text-primary transition"
                title="Abrir Mirror em nova aba"
              >
                <ExternalLink className="h-3 w-3" />
              </a>
            </li>
          );
        })}
      </ul>
    </HudCard>
  );
};
