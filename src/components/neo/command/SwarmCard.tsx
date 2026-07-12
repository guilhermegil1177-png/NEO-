import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, GitBranch, Layers, Play, RefreshCw, Zap } from 'lucide-react';
import { HudCard } from './HudCard';
import { useMcp } from '@/hooks/useMcp';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Tab = 'status' | 'workspace' | 'log';

export const SwarmCard = () => {
  const { ruflo, swarm, calling, discovering, initSwarm, spawnAgent, discover } = useMcp();
  const [tab, setTab] = useState<Tab>('status');
  const [spawning, setSpawning] = useState(false);

  const rufloOnline = ruflo?.status === 'online';

  const handleInitSwarm = async () => {
    if (!rufloOnline) {
      toast.error('Ruflo offline — inicia com: npx ruflo mcp start');
      return;
    }
    try {
      await initSwarm('hierarchical', 8);
      toast.success('Swarm hierárquico iniciado — 8 agentes.');
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleSpawnCoder = async () => {
    if (!rufloOnline) return;
    setSpawning(true);
    try {
      await spawnAgent('coder', `coder-${Date.now().toString(36)}`);
      toast.success('Agente coder lançado.');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSpawning(false);
    }
  };

  const tabs: { key: Tab; label: string; Icon: typeof Activity }[] = [
    { key: 'status',    label: 'HIVE',      Icon: Activity },
    { key: 'workspace', label: 'FILES',     Icon: GitBranch },
    { key: 'log',       label: 'LOG',       Icon: Layers },
  ];

  return (
    <HudCard
      title="RUFLO HIVE"
      subtitle={ruflo ? `${ruflo.toolCount} TOOLS` : 'OFFLINE'}
      delay={0.2}
      right={
        <button
          onClick={discover}
          disabled={discovering}
          className="p-1 rounded hover:bg-primary/10 text-muted-foreground hover:text-primary transition"
          title="Rediscover"
        >
          <RefreshCw className={cn('h-3 w-3', discovering && 'animate-spin')} />
        </button>
      }
      bodyClassName="flex flex-col gap-2"
    >
      {/* Ruflo status badge */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={cn('status-dot', rufloOnline ? 'status-on' : 'status-off')} />
          <span className="neo-mono text-[10px] uppercase tracking-widest">
            {rufloOnline ? 'RUFLO · ONLINE' : 'RUFLO · OFFLINE'}
          </span>
        </div>
        {rufloOnline && (
          <span className="neo-mono text-[9px] text-muted-foreground">
            {ruflo?.toolCount} tools
          </span>
        )}
      </div>

      {/* Offline instructions */}
      {!rufloOnline && (
        <div className="px-2 py-2 rounded border border-yellow-500/20 bg-yellow-500/5">
          <p className="neo-mono text-[9px] text-yellow-400/80 leading-relaxed">
            Para activar o Ruflo:<br />
            <span className="text-yellow-300">npx ruflo init</span><br />
            <span className="text-yellow-300">npx ruflo mcp start</span>
          </p>
        </div>
      )}

      {/* Quick actions */}
      {rufloOnline && (
        <div className="flex gap-1.5">
          <button
            onClick={handleInitSwarm}
            disabled={calling}
            className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded border border-primary/25 hover:border-primary/60 hover:bg-primary/8 text-primary transition disabled:opacity-40 neo-mono text-[9px] uppercase tracking-wider"
          >
            <Zap className="h-3 w-3" />
            INIT SWARM
          </button>
          <button
            onClick={handleSpawnCoder}
            disabled={calling || spawning}
            className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded border border-primary/25 hover:border-primary/60 hover:bg-primary/8 text-primary transition disabled:opacity-40 neo-mono text-[9px] uppercase tracking-wider"
          >
            <Play className="h-3 w-3" />
            + CODER
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-primary/15">
        {tabs.map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              'flex-1 flex items-center justify-center gap-1 py-1.5 neo-mono text-[9px] uppercase tracking-widest transition-colors',
              tab === key
                ? 'text-primary border-b border-primary'
                : 'text-muted-foreground hover:text-foreground/70'
            )}
          >
            <Icon className="h-2.5 w-2.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="overflow-y-auto neo-scroll max-h-[180px]"
        >
          {/* HIVE tab — capabilities preview */}
          {tab === 'status' && (
            <div className="space-y-1">
              {ruflo?.capabilities?.length ? (
                ruflo.capabilities.map((cap) => (
                  <div key={cap} className="flex items-center gap-2 px-1 py-0.5">
                    <span className="h-1 w-1 rounded-full bg-primary/50 shrink-0" />
                    <span className="neo-mono text-[10px] text-foreground/70">{cap}</span>
                  </div>
                ))
              ) : (
                <p className="neo-mono text-[11px] text-muted-foreground px-1">
                  {rufloOnline ? 'Carregando tools...' : 'Sem dados — Ruflo offline.'}
                </p>
              )}
            </div>
          )}

          {/* FILES tab — workspace staging */}
          {tab === 'workspace' && (
            <div className="space-y-1">
              {swarm?.workspaceFiles?.length ? (
                swarm.workspaceFiles.map((f) => (
                  <div key={f.file_path} className="flex items-center gap-2 px-1 py-1 rounded hover:bg-primary/5">
                    <span className="neo-mono text-[8px] text-primary/50 uppercase">{f.language ?? '??'}</span>
                    <span className="neo-mono text-[10px] text-foreground/80 truncate flex-1">{f.file_path}</span>
                  </div>
                ))
              ) : (
                <p className="neo-mono text-[11px] text-muted-foreground px-1">Workspace limpo.</p>
              )}
            </div>
          )}

          {/* LOG tab — recent executions */}
          {tab === 'log' && (
            <div className="space-y-1">
              {swarm?.recentExecutions?.length ? (
                swarm.recentExecutions.map((ex, i) => (
                  <div key={i} className="flex items-center gap-2 px-1 py-0.5">
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full shrink-0',
                        ex.execution_status === 'success' ? 'bg-green-400' : 'bg-red-400'
                      )}
                    />
                    <span className="neo-mono text-[10px] text-foreground/75 flex-1 truncate">
                      {ex.tool_name}
                    </span>
                    {ex.execution_time_ms != null && (
                      <span className="neo-mono text-[9px] text-muted-foreground shrink-0">
                        {ex.execution_time_ms}ms
                      </span>
                    )}
                  </div>
                ))
              ) : (
                <p className="neo-mono text-[11px] text-muted-foreground px-1">Sem execuções recentes.</p>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* HUD Alerts */}
      {(swarm?.hudAlerts?.length ?? 0) > 0 && (
        <div className="mt-1 space-y-1">
          <p className="neo-mono text-[8px] uppercase tracking-widest text-yellow-400/70 px-1">
            ● SENTINEL ALERTS
          </p>
          {swarm!.hudAlerts.slice(0, 2).map((alert, i) => (
            <div key={i} className="px-2 py-1 rounded border border-yellow-500/20 bg-yellow-500/5">
              <p className="neo-mono text-[9px] text-yellow-300/80 uppercase tracking-wider">
                {alert.origem_dados}
              </p>
              <p className="neo-mono text-[10px] text-foreground/70 line-clamp-2 leading-snug mt-0.5">
                {(() => {
                  try {
                    const p = JSON.parse(alert.conteudo_bruto);
                    return typeof p === 'string' ? p : JSON.stringify(p).slice(0, 100);
                  } catch {
                    return alert.conteudo_bruto.slice(0, 100);
                  }
                })()}
              </p>
            </div>
          ))}
        </div>
      )}
    </HudCard>
  );
};
