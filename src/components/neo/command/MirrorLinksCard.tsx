import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { HudCard } from "./HudCard";
import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface BotLink {
  id: string;
  nome: string;
  status_link: string | null;
  tipo: string | null;
}

export const MirrorLinksCard = () => {
  const [bots, setBots] = useState<BotLink[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("neo_bots")
        .select("id, nome, status_link, tipo")
        .order("created_at", { ascending: false });
      if (!cancelled) {
        setBots((data as BotLink[] | null) ?? []);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const copyLink = (id: string) => {
    const url = `${window.location.origin}/m/${id}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copiado");
  };

  return (
    <HudCard
      title="MIRROR LINKS"
      subtitle={`${bots.length} NODES`}
      delay={0.25}
      bodyClassName="overflow-y-auto neo-scroll max-h-[280px]"
    >
      {loading ? (
        <p className="neo-mono text-[11px] text-muted-foreground">Mapeando projeções...</p>
      ) : bots.length === 0 ? (
        <p className="neo-mono text-[11px] text-muted-foreground">
          Sem espelhos. Cria um bot na tabela neo_bots.
        </p>
      ) : (
        <ul className="space-y-2">
          {bots.map((b) => {
            const online = b.status_link?.includes("🟢") || b.status_link === "online";
            return (
              <li
                key={b.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded border border-primary/15 hover:border-primary/40 hover:bg-primary/5 transition-colors group"
              >
                <span className={`status-dot ${online ? "status-on" : "status-off"}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-medium text-foreground/95 truncate">{b.nome}</p>
                  <p className="neo-mono text-[9px] uppercase tracking-widest text-muted-foreground truncate">
                    /m/{b.id.slice(0, 8)}
                  </p>
                </div>
                <button
                  onClick={() => copyLink(b.id)}
                  className="p-1 rounded hover:bg-primary/15 text-muted-foreground hover:text-primary opacity-60 group-hover:opacity-100 transition"
                  title="Copiar link"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <a
                  href={`/m/${b.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1 rounded hover:bg-primary/15 text-muted-foreground hover:text-primary opacity-60 group-hover:opacity-100 transition"
                  title="Abrir mirror"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </HudCard>
  );
};
