import { useEffect, useState } from "react";
import { GitBranch, RefreshCw, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useGithub } from "@/hooks/useGithub";
import { HudCard } from "./HudCard";
import { cn } from "@/lib/utils";

interface PerfilRow {
  id: string;
  intensidade: number | null;
  created_at: string | null;
  [key: string]: unknown;
}

export const SystemStatusCard = () => {
  const [rows, setRows] = useState<PerfilRow[]>([]);
  const [dnaLoading, setDnaLoading] = useState(true);
  const { user, loading: ghLoading, error: ghError, connected, checkStatus } = useGithub();

  // Carrega perfil cognitivo
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("perfil_cognitivo")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(12);
      if (!cancelled) {
        setRows(((data ?? []) as unknown) as PerfilRow[]);
        setDnaLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <HudCard
      title="SYSTEM DNA"
      subtitle={`${rows.length} TRAÇOS`}
      delay={0.05}
      bodyClassName="flex flex-col gap-3 overflow-y-auto neo-scroll max-h-[320px]"
    >
      {/* ── GitHub Status Block ─────────────────────────── */}
      <div className="rounded border border-primary/15 bg-primary/3 px-3 py-2.5">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <GitBranch className="h-3 w-3 text-primary/60" />
            <span className="neo-mono text-[9px] uppercase tracking-widest text-primary/70">
              GitHub
            </span>
          </div>
          <button
            onClick={checkStatus}
            disabled={ghLoading}
            className="p-0.5 rounded hover:bg-primary/10 text-muted-foreground hover:text-primary transition"
            title="Re-verificar conexão"
          >
            <RefreshCw className={cn("h-2.5 w-2.5", ghLoading && "animate-spin")} />
          </button>
        </div>

        {ghLoading && !user ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span className="neo-mono text-[10px]">A verificar token...</span>
          </div>
        ) : connected && user ? (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3 w-3 text-green-400 shrink-0" />
              <span className="neo-mono text-[10px] text-green-400 uppercase tracking-wider">
                Conectado
              </span>
            </div>
            <div className="flex items-center gap-2 pl-1">
              {user.avatar_url && (
                <img
                  src={user.avatar_url}
                  alt={user.login}
                  className="h-5 w-5 rounded-full border border-primary/20"
                />
              )}
              <div>
                <p className="neo-mono text-[11px] text-foreground/90 font-medium">
                  {user.name || user.login}
                </p>
                <p className="neo-mono text-[9px] text-muted-foreground">
                  @{user.login} · {user.public_repos + user.private_repos} repos
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <XCircle className="h-3 w-3 text-red-400 shrink-0" />
              <span className="neo-mono text-[10px] text-red-400 uppercase tracking-wider">
                Desconectado
              </span>
            </div>
            {ghError && (
              <p className="neo-mono text-[9px] text-red-400/70 pl-5 leading-relaxed">
                {ghError.slice(0, 80)}
              </p>
            )}
            <p className="neo-mono text-[9px] text-muted-foreground pl-5 leading-relaxed">
              Adiciona GITHUB_TOKEN nas variáveis da Vercel.
            </p>
          </div>
        )}
      </div>

      {/* ── Cognitive DNA ───────────────────────────────── */}
      <div>
        <p className="neo-mono text-[8px] uppercase tracking-widest text-primary/50 mb-2 px-1">
          ● ADN Cognitivo
        </p>
        {dnaLoading ? (
          <p className="neo-mono text-[11px] text-muted-foreground px-1">Sincronizando...</p>
        ) : rows.length === 0 ? (
          <p className="neo-mono text-[11px] text-muted-foreground px-1">
            Sem traços. Diz ao Neo quem és.
          </p>
        ) : (
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.id} className="border-l border-primary/25 pl-3">
                <p className="neo-mono text-[9px] uppercase tracking-widest text-primary/60">
                  {String(r["traço"] ?? "geral")}
                </p>
                <p className="text-[11px] text-foreground/80 leading-snug">
                  {String(r["valor"] ?? "")}
                </p>
                {r.intensidade != null && (
                  <div className="mt-1 h-0.5 rounded-full bg-primary/10 overflow-hidden w-full max-w-[80px]">
                    <div
                      className="h-full bg-primary/40 rounded-full"
                      style={{ width: `${(Number(r.intensidade) / 10) * 100}%` }}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </HudCard>
  );
};
