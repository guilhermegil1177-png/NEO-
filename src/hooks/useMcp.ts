import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

// ─── Types ────────────────────────────────────────────────
export interface McpServer {
  id: string;
  agent_name: string;
  agent_type: string | null;
  connection_type: string;
  server_url: string;
  is_active: boolean;
  capabilities: Record<string, unknown>;
  last_ping_at: string | null;
}

export interface RufloStatus {
  status: 'online' | 'offline';
  url: string;
  toolCount: number;
  capabilities: string[];
}

export interface SwarmState {
  recentExecutions: Array<{
    tool_name: string;
    execution_status: string;
    execution_time_ms: number | null;
    created_at: string;
  }>;
  hudAlerts: Array<{
    origem_dados: string;
    conteudo_bruto: string;
    analise_alinhamento: number | null;
    created_at: string;
  }>;
  workspaceFiles: Array<{
    file_path: string;
    language: string | null;
    updated_at: string;
  }>;
}

// ─── Helper: get auth token ───────────────────────────────
async function getAuthHeader(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ─── Hook ─────────────────────────────────────────────────
export function useMcp() {
  const [servers, setServers] = useState<McpServer[]>([]);
  const [ruflo, setRuflo] = useState<RufloStatus | null>(null);
  const [swarm, setSwarm] = useState<SwarmState | null>(null);
  const [discovering, setDiscovering] = useState(false);
  const [calling, setCalling] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Discover: lista servidores + estado Ruflo ───────────
  const discover = useCallback(async () => {
    setDiscovering(true);
    try {
      const headers = await getAuthHeader();
      const res = await fetch('/api/mcp?action=discover', { headers });
      if (!res.ok) return;
      const data = await res.json();
      setServers(data.servers ?? []);
      setRuflo(data.ruflo ?? null);
    } catch (e) {
      console.error('[useMcp] discover error:', e);
    } finally {
      setDiscovering(false);
    }
  }, []);

  // ── Swarm status poll ───────────────────────────────────
  const fetchSwarmStatus = useCallback(async () => {
    try {
      const headers = await getAuthHeader();
      const res = await fetch('/api/mcp?action=status', { headers });
      if (!res.ok) return;
      const data = await res.json();
      setSwarm(data);
    } catch {
      // silencioso — não quebra o UI
    }
  }, []);

  // ── Call a Ruflo MCP tool ───────────────────────────────
  const callTool = useCallback(async (
    tool: string,
    args: Record<string, unknown> = {},
    serverId?: string
  ): Promise<unknown> => {
    setCalling(true);
    try {
      const headers = await getAuthHeader();
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ tool, args, server_id: serverId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      // Refresh swarm status after tool call
      await fetchSwarmStatus();
      return data.result;
    } finally {
      setCalling(false);
    }
  }, [fetchSwarmStatus]);

  // ── Swarm shortcuts ─────────────────────────────────────

  const initSwarm = useCallback((
    topology: 'hierarchical' | 'mesh' | 'adaptive' = 'hierarchical',
    maxAgents = 8
  ) => callTool('swarm_init', { topology, maxAgents, strategy: 'specialized' }), [callTool]);

  const spawnAgent = useCallback((
    type: string,
    name: string
  ) => callTool('agent_spawn', { type, name }), [callTool]);

  const memorySearch = useCallback((
    query: string,
    namespace = 'patterns',
    limit = 5
  ) => callTool('memory_search', { query, namespace, limit }), [callTool]);

  const memoryStore = useCallback((
    key: string,
    value: string,
    namespace = 'patterns'
  ) => callTool('memory_store', { key, value, namespace }), [callTool]);

  // ── Auto-poll swarm status every 8s ────────────────────
  useEffect(() => {
    discover();
    fetchSwarmStatus();

    pollRef.current = setInterval(fetchSwarmStatus, 8000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [discover, fetchSwarmStatus]);

  return {
    // State
    servers,
    ruflo,
    swarm,
    discovering,
    calling,
    // Actions
    discover,
    callTool,
    initSwarm,
    spawnAgent,
    memorySearch,
    memoryStore,
  };
}
