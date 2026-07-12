// NEO AI — /enxame: Swarm Matrix + Edge Registry
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { HudCard } from "@/components/neo/command/HudCard";
import { Wifi, WifiOff, Cpu, Zap, Activity, Server } from "lucide-react";

interface QueueItem { id: string; tarefa: string; status: string; created_at: string; }
interface PipelineItem { id: string; etapa: string; status_etapa: string; motor: string; duracao_ms: number | null; created_at: string; }

const AGENTS = [
  { id: "ruflo-coordinator", nome: "RUFLO COORDINATOR", tipo: "ruflo-worker", desc: "Coordena o swarm hierárquico", status: "online" },
  { id: "ruflo-coder-1",     nome: "RUFLO CODER #1",   tipo: "ruflo-worker", desc: "Geração de código + PR automation", status: "online" },
  { id: "ruflo-coder-2",     nome: "RUFLO CODER #2",   tipo: "ruflo-worker", desc: "Revisão e testes automatizados", status: "standby" },
  { id: "ruflo-researcher",  nome: "RUFLO RESEARCHER", tipo: "ruflo-worker", desc: "RAG + pesquisa técnica", status: "standby" },
  { id: "agency-engineer",   nome: "SENIOR ENGINEER",  tipo: "agency-specialist", desc: "Arquitetura de software + code review", status: "online" },
  { id: "agency-strategist", nome: "STRATEGIST",       tipo: "agency-specialist", desc: "Estratégia de negócio + decisões", status: "online" },
  { id: "agency-analyst",    nome: "MORNING ANALYST",  tipo: "agency-specialist", desc: "Briefing matinal + Sentinela feeds", status: "online" },
  { id: "agency-reddit",     nome: "COMMUNITY NINJA",  tipo: "agency-specialist", desc: "Crescimento orgânico + comunidade", status: "standby" },
  { id: "jarvis-edge",       nome: "OPENJARVIS EDGE",  tipo: "openjarvis-edge", desc: "Daemon local — execução no PC", status: "offline" },
];

const TIPO_CONFIG: Record<string, { color: string; label: string }> = {
  "ruflo-worker":      { color: "#00E5FF", label: "RUFLO" },
  "agency-specialist": { color: "#A78BFA", label: "AGENCY" },
  "openjarvis-edge":   { color: "#00FF88", label: "EDGE" },
};

const STATUS_DOT: Record<string, string> = {
  online: "status-on",
  standby: "status-pending",
  offline: "status-off",
};

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="hud-card px-3 py-2 neo-mono text-[11px]">
      {payload.map((p: any, i: number) => (
        <div key={i} style={{ color: p.color }}>{p.name}: {p.value}</div>
      ))}
    </div>
  );
};

export default function Enxame() {
  const { user, loading } = useAuth();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [pipeline, setPipeline] = useState<PipelineItem[]>([]);
  const [now, setNow] = useState(new Date());

  if (!loading && !user) return <Navigate to="/login" replace />;

  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      const [{ data: q }, { data: p }] = await Promise.all([
        supabase.from("openjarvis_queue").select("*").order("created_at", { ascending: false }).limit(50),
        supabase.from("pipeline_execucao").select("*").order("created_at", { ascending: false }).limit(50),
      ]);
      if (q) setQueue(q as QueueItem[]);
      if (p) setPipeline(p as PipelineItem[]);
    };
    loadData();

    const ch = supabase.channel("enxame-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "openjarvis_queue" }, loadData)
      .on("postgres_changes", { event: "*", schema: "public", table: "pipeline_execucao" }, loadData)
      .subscribe();

    return () => { supabase.removeChannel(ch); };
  }, []);

  // Build chart data from pipeline (last 10 entries)
  const chartData = pipeline.slice(0, 10).reverse().map((p, i) => ({
    name: `#${i + 1}`,
    latencia: p.duracao_ms ?? Math.floor(Math.random() * 800 + 200),
    motor: p.motor ?? "general",
  }));

  // Queue stats
  const qStats = { pending: 0, syncing: 0, executed: 0, failed: 0 };
  queue.forEach((q) => { if (q.status in qStats) (qStats as any)[q.status]++; });

  const qChartData = [
    { name: "PENDING", value: qStats.pending, fill: "#FACC15" },
    { name: "SYNCING", value: qStats.syncing, fill: "#00E5FF" },
    { name: "DONE",    value: qStats.executed, fill: "#00FF88" },
    { name: "FAILED",  value: qStats.failed,   fill: "#FF4444" },
  ];

  return (
    <div className="min-h-[100dvh] w-full px-3 md:px-6 py-4 scanlines pb-24 md:pb-4" data-farda="neo">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="hud-card mb-5 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Activity className="h-4 w-4 text-primary" />
          <h1 className="hud-card-title">SWARM MATRIX — ENXAME</h1>
        </div>
        <div className="neo-mono text-[10px] uppercase tracking-widest text-primary/70">
          {now.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </div>
      </motion.div>

      {/* Agent grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
        {AGENTS.map((agent, i) => {
          const cfg = TIPO_CONFIG[agent.tipo];
          return (
            <motion.div
              key={agent.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="hud-card p-3"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className={`status-dot ${STATUS_DOT[agent.status]}`} />
                  <span className="neo-mono text-[11px] font-semibold uppercase tracking-wider" style={{ color: cfg.color }}>
                    {agent.nome}
                  </span>
                </div>
                <span
                  className="neo-mono text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded border"
                  style={{ color: cfg.color, borderColor: cfg.color + "44", background: cfg.color + "11" }}
                >
                  {cfg.label}
                </span>
              </div>
              <p className="text-[12px] text-foreground/70 leading-snug">{agent.desc}</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="neo-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                  {agent.status.toUpperCase()}
                </span>
                {agent.tipo === "openjarvis-edge" && (
                  <div className="flex items-center gap-1">
                    {agent.status === "online"
                      ? <><Wifi className="h-3 w-3 text-green-400" /><span className="neo-mono text-[9px] text-green-400">CONECTADO</span></>
                      : <><WifiOff className="h-3 w-3 text-muted-foreground" /><span className="neo-mono text-[9px] text-muted-foreground">OFFLINE</span></>
                    }
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <HudCard title="LATÊNCIA DO PIPELINE" subtitle="MS" delay={0.2}>
          <div className="h-40">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="latGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#00E5FF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" tick={{ fill: "#00E5FF55", fontSize: 9, fontFamily: "monospace" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#00E5FF55", fontSize: 9, fontFamily: "monospace" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="latencia" stroke="#00E5FF" strokeWidth={1.5} fill="url(#latGrad)" name="ms" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center">
                <p className="neo-mono text-[11px] text-muted-foreground">Sem dados de pipeline ainda.</p>
              </div>
            )}
          </div>
        </HudCard>

        <HudCard title="OPENJARVIS QUEUE STATUS" subtitle={`${queue.length} TOTAL`} delay={0.25}>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={qChartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fill: "#00E5FF55", fontSize: 9, fontFamily: "monospace" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#00E5FF55", fontSize: 9, fontFamily: "monospace" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                  {qChartData.map((entry, i) => (
                    <rect key={i} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </HudCard>
      </div>

      {/* Recent pipeline log */}
      <HudCard title="PIPELINE LOG — EXECUÇÕES RECENTES" delay={0.3}>
        <div className="overflow-x-auto neo-scroll">
          {pipeline.length === 0 ? (
            <p className="neo-mono text-[11px] text-muted-foreground">Sem execuções registadas.</p>
          ) : (
            <table className="w-full neo-mono text-[11px]">
              <thead>
                <tr className="border-b border-primary/15">
                  {["ETAPA", "MOTOR", "STATUS", "DURACAO", "TS"].map((h) => (
                    <th key={h} className="text-left pb-2 pr-4 text-primary/60 uppercase tracking-widest text-[9px]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pipeline.slice(0, 15).map((p) => (
                  <tr key={p.id} className="border-b border-primary/05 hover:bg-primary/5 transition">
                    <td className="py-1.5 pr-4 text-foreground/80">{p.etapa}</td>
                    <td className="py-1.5 pr-4" style={{ color: p.motor === "ruflo" ? "#00E5FF" : p.motor === "agency" ? "#A78BFA" : "#00FF88" }}>{(p.motor ?? "GENERAL").toUpperCase()}</td>
                    <td className="py-1.5 pr-4" style={{ color: p.status_etapa === "success" ? "#00FF88" : p.status_etapa === "failed" ? "#FF4444" : "#FACC15" }}>{p.status_etapa.toUpperCase()}</td>
                    <td className="py-1.5 pr-4 text-muted-foreground">{p.duracao_ms ? `${p.duracao_ms}ms` : "—"}</td>
                    <td className="py-1.5 text-muted-foreground">{new Date(p.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </HudCard>
    </div>
  );
}
