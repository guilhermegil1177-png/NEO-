import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { HudCard } from "./HudCard";

interface VaultRow {
  id: string;
  category: string | null;
  content: string;
  created_at: string | null;
}

export const NeuralVaultCard = () => {
  const [rows, setRows] = useState<VaultRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase
        .from("memoria_neural")
        .select("id, category, content, created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      if (!cancelled) {
        setRows((data as VaultRow[] | null) ?? []);
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 15000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  return (
    <HudCard
      title="NEURAL VAULT"
      subtitle={`${rows.length} ESS.`}
      delay={0.15}
      bodyClassName="overflow-y-auto neo-scroll max-h-[280px]"
    >
      {loading ? (
        <p className="neo-mono text-[11px] text-muted-foreground">Carregando essências...</p>
      ) : rows.length === 0 ? (
        <p className="neo-mono text-[11px] text-muted-foreground">
          Cofre vazio. O Neo aprenderá com cada interação.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((r, i) => (
            <li
              key={r.id}
              className="relative flex gap-2 text-[12px] leading-snug animate-fade-up"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <span className="neo-mono text-primary/60 text-[10px] mt-0.5">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-foreground/85 flex-1">{r.content}</span>
            </li>
          ))}
        </ul>
      )}
    </HudCard>
  );
};
