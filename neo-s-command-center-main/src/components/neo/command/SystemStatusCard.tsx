import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { HudCard } from "./HudCard";

interface PerfilRow {
  id: string;
  intensidade: number | null;
  created_at: string | null;
  [key: string]: unknown;
}

export const SystemStatusCard = () => {
  const [rows, setRows] = useState<PerfilRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("perfil_cognitivo")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30);
      if (!cancelled) {
        setRows(((data ?? []) as unknown) as PerfilRow[]);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <HudCard
      title="SYSTEM DNA"
      subtitle={`${rows.length} CORE`}
      delay={0.05}
      bodyClassName="overflow-y-auto neo-scroll max-h-[280px]"
    >
      {loading ? (
        <p className="neo-mono text-[11px] text-muted-foreground">Sincronizando ADN...</p>
      ) : rows.length === 0 ? (
        <p className="neo-mono text-[11px] text-muted-foreground">
          Sem traços registados. Diz ao Neo o que ele deve saber.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id} className="border-l border-primary/30 pl-3">
              <p className="neo-mono text-[9px] uppercase tracking-widest text-primary/70">
                {String(r["traço"] ?? "geral")}
              </p>
              <p className="text-[12px] text-foreground/85 leading-snug">
                {String(r["valor"] ?? "")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </HudCard>
  );
};
