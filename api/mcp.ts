import { createClient } from '@supabase/supabase-js';

// ════════════════════════════════════════════════════════
// NEO MCP BRIDGE v1.0
// Proxies JSON-RPC commands from the UI to Ruflo MCP server
// and logs every execution to mcp_tool_execution_logs
// ════════════════════════════════════════════════════════

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

const RUFLO_MCP_URL = process.env.RUFLO_MCP_URL || 'http://localhost:3001';

// ── Auth ──────────────────────────────────────────────────
async function verifyUser(authHeader?: string): Promise<string | null> {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.replace('Bearer ', '').trim();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user.id;
}

// ── Log execution ─────────────────────────────────────────
async function logExecution(params: {
  userId: string;
  serverId?: string;
  toolName: string;
  args: Record<string, unknown>;
  status: 'success' | 'failed' | 'pending';
  response?: unknown;
  timeMs?: number;
  error?: string;
}) {
  await supabase.from('mcp_tool_execution_logs').insert({
    user_id: params.userId,
    server_id: params.serverId ?? null,
    tool_name: params.toolName,
    arguments: params.args,
    execution_status: params.status,
    raw_response: params.response ?? null,
    execution_time_ms: params.timeMs ?? null,
    error_message: params.error ?? null,
  });
}

// ── Route handlers ────────────────────────────────────────

// GET /api/mcp?action=discover — lista servidores MCP registados + ping Ruflo
async function handleDiscover(userId: string, res: any) {
  const { data: servers } = await supabase
    .from('mcp_servers')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  // Tenta fazer ping ao Ruflo para verificar se está online
  let rufloStatus = 'offline';
  let rufloCapabilities: string[] = [];
  try {
    const ping = await fetch(`${RUFLO_MCP_URL}/health`, {
      signal: AbortSignal.timeout(3000),
    });
    if (ping.ok) {
      rufloStatus = 'online';
      // Tenta obter lista de tools do Ruflo
      const toolsRes = await fetch(`${RUFLO_MCP_URL}/tools`, {
        signal: AbortSignal.timeout(5000),
      });
      if (toolsRes.ok) {
        const toolsData = await toolsRes.json();
        rufloCapabilities = toolsData.tools?.map((t: any) => t.name) ?? [];
      }
    }
  } catch {
    rufloStatus = 'offline';
  }

  return res.status(200).json({
    servers: servers ?? [],
    ruflo: {
      status: rufloStatus,
      url: RUFLO_MCP_URL,
      toolCount: rufloCapabilities.length,
      capabilities: rufloCapabilities.slice(0, 20), // preview dos primeiros 20
    },
  });
}

// POST /api/mcp — executa um tool via Ruflo MCP
async function handleMessage(userId: string, body: any, res: any) {
  const { tool, args = {}, server_id } = body;

  if (!tool || typeof tool !== 'string') {
    return res.status(400).json({ error: 'tool é obrigatório' });
  }

  const start = Date.now();

  // Caso especial: tools de memória são interceptados e guardados no Supabase também
  if (tool === 'memory_store' && args.key && args.value) {
    try {
      await supabase.from('memoria_neural').insert({
        category: args.namespace ?? 'swarm',
        content: `[${args.key}] ${args.value}`,
        metadata: { source: 'ruflo_swarm', namespace: args.namespace },
      });
    } catch {
      // não bloqueia — é fire-and-forget
    }
  }

  try {
    // Chama o Ruflo MCP via JSON-RPC
    const rufloRes = await fetch(`${RUFLO_MCP_URL}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: crypto.randomUUID(),
        method: 'tools/call',
        params: { name: tool, arguments: args },
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!rufloRes.ok) {
      const errText = await rufloRes.text();
      await logExecution({
        userId, serverId: server_id, toolName: tool, args,
        status: 'failed', error: errText, timeMs: Date.now() - start,
      });
      return res.status(502).json({ error: 'Ruflo MCP error', detail: errText });
    }

    const result = await rufloRes.json();
    const timeMs = Date.now() - start;

    await logExecution({
      userId, serverId: server_id, toolName: tool, args,
      status: 'success', response: result, timeMs,
    });

    // Se for evento de swarm, guarda no sentinel HUD
    if (['swarm_init', 'agent_spawn', 'swarm_status'].includes(tool)) {
      await supabase.from('sentinela_scans').insert({
        user_id: userId,
        origem_dados: 'swarm_event',
        conteudo_bruto: JSON.stringify(result?.result ?? result),
        analise_alinhamento: 85,
        metadata: { tool, args },
      });
    }

    return res.status(200).json({ result: result?.result ?? result, timeMs });

  } catch (err: any) {
    const timeMs = Date.now() - start;
    await logExecution({
      userId, serverId: server_id, toolName: tool, args,
      status: 'failed', error: err.message, timeMs,
    });
    return res.status(500).json({ error: 'MCP bridge error', detail: err.message });
  }
}

// GET /api/mcp?action=status — estado do swarm em tempo real
async function handleSwarmStatus(userId: string, res: any) {
  // Últimas execuções
  const { data: logs } = await supabase
    .from('mcp_tool_execution_logs')
    .select('tool_name, execution_status, execution_time_ms, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(10);

  // Alertas HUD não lidos
  const { data: alerts } = await supabase
    .from('sentinela_scans')
    .select('origem_dados, conteudo_bruto, analise_alinhamento, created_at')
    .eq('user_id', userId)
    .eq('status_hud', 'unread')
    .order('created_at', { ascending: false })
    .limit(5);

  // Workspace files activos
  const { data: files } = await supabase
    .from('workspace_files')
    .select('file_path, language, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(8);

  return res.status(200).json({
    recentExecutions: logs ?? [],
    hudAlerts: alerts ?? [],
    workspaceFiles: files ?? [],
  });
}

// ── Main handler ──────────────────────────────────────────
export default async function handler(req: any, res: any) {
  const origin = req.headers.origin || '';
  const allowed =
    process.env.NODE_ENV !== 'production' ||
    origin === (process.env.ALLOWED_ORIGIN || '');
  res.setHeader('Access-Control-Allow-Origin', allowed ? origin : '');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const userId = await verifyUser(req.headers.authorization);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  // GET /api/mcp?action=discover | status
  if (req.method === 'GET') {
    const action = req.query?.action;
    if (action === 'discover') return handleDiscover(userId, res);
    if (action === 'status')   return handleSwarmStatus(userId, res);
    return res.status(400).json({ error: 'action must be discover or status' });
  }

  // POST /api/mcp
  if (req.method === 'POST') return handleMessage(userId, req.body, res);

  return res.status(405).json({ error: 'Method not allowed' });
}
