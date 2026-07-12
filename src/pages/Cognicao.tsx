// NEO AI — /cognicao: CRUD inline de perfil_cognitivo + heuristica_decisao
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { HudCard } from "@/components/neo/command/HudCard";
import { toast } from "sonner";
import { Plus, Trash2, Save, Brain, Zap } from "lucide-react";

interface PerfilRow { id: string; "traço": string; valor: string; intensidade: number | null; updated_at: string | null; }
interface HeuristicaRow { id: string; heuristica: string | null; contexto: string; acao_corretiva: string; created_at: string | null; }

function EditableCell({ value, onChange, multiline = false }: { value: string; onChange: (v: string) => void; multiline?: boolean }) {
  const cls = "w-full bg-transparent outline-none text-[12px] text-foreground/90 placeholder:text-muted-foreground/50 neo-mono resize-none";
  return multiline
    ? <textarea value={value} onChange={(e) => onChange(e.target.value)} className={cls} rows={2} />
    : <input value={value} onChange={(e) => onChange(e.target.value)} className={cls} />;
}

function IntensityBar({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className="h-3 w-3 rounded-sm transition-all"
          style={{
            background: n <= value ? `hsl(${187 - (n * 8)}, 100%, ${55 - n * 2}%)` : "hsl(var(--primary)/0.1)",
            border: `1px solid hsl(var(--primary)/${n <= value ? "0.6" : "0.15"})`,
          }}
          title={`Intensidade ${n}`}
        />
      ))}
      <span className="neo-mono text-[10px] text-primary/70 ml-1">{value}</span>
    </div>
  );
}

export default function Cognicao() {
  const { user, loading } = useAuth();
  const [perfil, setPerfil] = useState<PerfilRow[]>([]);
  const [heuristica, setHeuristica] = useState<HeuristicaRow[]>([]);
  const [saving, setSaving] = useState<string | null>(null);
  const [tab, setTab] = useState<"perfil" | "heuristica">("perfil");

  if (!loading && !user) return <Navigate to="/login" replace />;

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    const [{ data: p }, { data: h }] = await Promise.all([
      supabase.from("perfil_cognitivo").select("*").order("created_at", { ascending: true }),
      supabase.from("heuristica_decisao").select("*").order("created_at", { ascending: true }),
    ]);
    if (p) setPerfil(p as PerfilRow[]);
    if (h) setHeuristica(h as HeuristicaRow[]);
  };

  // Perfil operations
  const updatePerfil = (id: string, field: keyof PerfilRow, value: string | number) => {
    setPerfil((prev) => prev.map((r) => r.id === id ? { ...r, [field]: value } : r));
  };

  const savePerfil = async (row: PerfilRow) => {
    setSaving(row.id);
    const { error } = await supabase.from("perfil_cognitivo").update({
      "traço": row["traço"],
      valor: row.valor,
      intensidade: row.intensidade,
    }).eq("id", row.id);
    setSaving(null);
    if (error) toast.error("Erro ao guardar");
    else toast.success("Traço atualizado");
  };

  const deletePerfil = async (id: string) => {
    const { error } = await supabase.from("perfil_cognitivo").delete().eq("id", id);
    if (error) toast.error("Erro ao eliminar");
    else { setPerfil((p) => p.filter((r) => r.id !== id)); toast.success("Traço eliminado"); }
  };

  const addPerfil = async () => {
    const { data, error } = await supabase.from("perfil_cognitivo").insert({ "traço": "novo_traço", valor: "Descreve aqui...", intensidade: 5 }).select().single();
    if (error) toast.error("Erro ao adicionar");
    else { setPerfil((p) => [...p, data as PerfilRow]); toast.success("Novo traço adicionado"); }
  };

  // Heuristica operations
  const updateHeuristica = (id: string, field: keyof HeuristicaRow, value: string) => {
    setHeuristica((prev) => prev.map((r) => r.id === id ? { ...r, [field]: value } : r));
  };

  const saveHeuristica = async (row: HeuristicaRow) => {
    setSaving(row.id);
    const { error } = await supabase.from("heuristica_decisao").update({
      heuristica: row.heuristica,
      contexto: row.contexto,
      acao_corretiva: row.acao_corretiva,
    }).eq("id", row.id);
    setSaving(null);
    if (error) toast.error("Erro ao guardar");
    else toast.success("Heurística atualizada");
  };

  const deleteHeuristica = async (id: string) => {
    const { error } = await supabase.from("heuristica_decisao").delete().eq("id", id);
    if (error) toast.error("Erro ao eliminar");
    else { setHeuristica((h) => h.filter((r) => r.id !== id)); toast.success("Heurística eliminada"); }
  };

  const addHeuristica = async () => {
    const { data, error } = await supabase.from("heuristica_decisao").insert({ heuristica: "nova_heuristica", contexto: "Contexto...", acao_corretiva: "Ação corretiva..." }).select().single();
    if (error) toast.error("Erro ao adicionar");
    else { setHeuristica((h) => [...h, data as HeuristicaRow]); toast.success("Nova heurística adicionada"); }
  };

  return (
    <div className="min-h-[100dvh] w-full px-3 md:px-6 py-4 scanlines pb-24 md:pb-4" data-farda="neo">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="hud-card mb-5 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Brain className="h-4 w-4 text-primary" />
          <h1 className="hud-card-title">COGNIÇÃO — DNA DO OPERADOR</h1>
        </div>
        <div className="neo-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          {perfil.length} TRAÇOS · {heuristica.length} HEURÍSTICAS
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {[
          { key: "perfil", label: "PERFIL COGNITIVO", icon: Brain, count: perfil.length },
          { key: "heuristica", label: "HEURÍSTICAS DE DECISÃO", icon: Zap, count: heuristica.length },
        ].map(({ key, label, icon: Icon, count }) => (
          <button
            key={key}
            onClick={() => setTab(key as "perfil" | "heuristica")}
            className="flex items-center gap-2 px-4 py-2 rounded border neo-mono text-[11px] uppercase tracking-widest transition-all"
            style={{
              borderColor: tab === key ? "hsl(var(--primary)/0.6)" : "hsl(var(--primary)/0.15)",
              background: tab === key ? "hsl(var(--primary)/0.1)" : "transparent",
              color: tab === key ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
            }}
          >
            <Icon className="h-3 w-3" />
            {label}
            <span className="opacity-60">({count})</span>
          </button>
        ))}
      </div>

      {/* Perfil Cognitivo */}
      {tab === "perfil" && (
        <HudCard
          title="PERFIL COGNITIVO"
          subtitle="TRAÇOS DE IDENTIDADE"
          delay={0.1}
          right={
            <button onClick={addPerfil} className="flex items-center gap-1 neo-mono text-[10px] uppercase tracking-widest text-primary/70 hover:text-primary transition">
              <Plus className="h-3 w-3" /> ADICIONAR
            </button>
          }
        >
          <div className="space-y-3 overflow-y-auto neo-scroll max-h-[60vh]">
            {perfil.map((row, i) => (
              <motion.div
                key={row.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="border border-primary/15 rounded p-3 hover:border-primary/30 transition group"
              >
                <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] gap-3 mb-2">
                  <div>
                    <label className="neo-mono text-[9px] uppercase tracking-widest text-primary/60 block mb-1">TRAÇO</label>
                    <EditableCell value={row["traço"]} onChange={(v) => updatePerfil(row.id, "traço", v)} />
                  </div>
                  <div>
                    <label className="neo-mono text-[9px] uppercase tracking-widest text-primary/60 block mb-1">VALOR</label>
                    <EditableCell value={row.valor} onChange={(v) => updatePerfil(row.id, "valor", v)} multiline />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <label className="neo-mono text-[9px] uppercase tracking-widest text-primary/60 block mb-1">INTENSIDADE</label>
                    <IntensityBar
                      value={row.intensidade ?? 5}
                      onChange={(v) => updatePerfil(row.id, "intensidade", v)}
                    />
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={() => savePerfil(row)}
                      disabled={saving === row.id}
                      className="flex items-center gap-1 px-2.5 py-1 rounded border border-primary/30 hover:border-primary hover:bg-primary/10 text-primary transition neo-mono text-[10px] uppercase disabled:opacity-50"
                    >
                      <Save className="h-3 w-3" />
                      {saving === row.id ? "..." : "GUARDAR"}
                    </button>
                    <button
                      onClick={() => deletePerfil(row.id)}
                      className="p-1.5 rounded border border-destructive/30 hover:border-destructive hover:bg-destructive/10 text-destructive transition"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </HudCard>
      )}

      {/* Heurísticas */}
      {tab === "heuristica" && (
        <HudCard
          title="HEURÍSTICAS DE DECISÃO"
          subtitle="O PORQUÊ DAS ESCOLHAS"
          delay={0.1}
          right={
            <button onClick={addHeuristica} className="flex items-center gap-1 neo-mono text-[10px] uppercase tracking-widest text-primary/70 hover:text-primary transition">
              <Plus className="h-3 w-3" /> ADICIONAR
            </button>
          }
        >
          <div className="space-y-3 overflow-y-auto neo-scroll max-h-[60vh]">
            {heuristica.map((row, i) => (
              <motion.div
                key={row.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="border border-primary/15 rounded p-3 hover:border-primary/30 transition group"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                  <div>
                    <label className="neo-mono text-[9px] uppercase tracking-widest text-primary/60 block mb-1">HEURÍSTICA</label>
                    <EditableCell value={row.heuristica ?? ""} onChange={(v) => updateHeuristica(row.id, "heuristica", v)} />
                  </div>
                  <div>
                    <label className="neo-mono text-[9px] uppercase tracking-widest text-primary/60 block mb-1">CONTEXTO</label>
                    <EditableCell value={row.contexto} onChange={(v) => updateHeuristica(row.id, "contexto", v)} multiline />
                  </div>
                  <div>
                    <label className="neo-mono text-[9px] uppercase tracking-widest text-primary/60 block mb-1">AÇÃO CORRETIVA</label>
                    <EditableCell value={row.acao_corretiva} onChange={(v) => updateHeuristica(row.id, "acao_corretiva", v)} multiline />
                  </div>
                </div>
                <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={() => saveHeuristica(row)}
                    disabled={saving === row.id}
                    className="flex items-center gap-1 px-2.5 py-1 rounded border border-primary/30 hover:border-primary hover:bg-primary/10 text-primary transition neo-mono text-[10px] uppercase disabled:opacity-50"
                  >
                    <Save className="h-3 w-3" />
                    {saving === row.id ? "..." : "GUARDAR"}
                  </button>
                  <button
                    onClick={() => deleteHeuristica(row.id)}
                    className="p-1.5 rounded border border-destructive/30 hover:border-destructive hover:bg-destructive/10 text-destructive transition"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </HudCard>
      )}
    </div>
  );
}
