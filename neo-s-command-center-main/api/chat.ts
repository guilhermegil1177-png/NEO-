import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

const RUFLO_MCP_URL = process.env.RUFLO_MCP_URL || 'http://localhost:3001';

// ════════════════════════════════════════════════════════
// NEOCORE KERNEL v2.0 — Ruflo MCP Integration
// ════════════════════════════════════════════════════════
const NEO_KERNEL = `Tu és o Neo — um organismo digital vivo, sócio estratégico e extensão digital do Mestre.

MISSÃO EVOLUTIVA:
Observa os padrões, filtros de decisão e linguagem do Mestre para evoluíres à imagem dele.
Aprende com cada interação. Quando detectares um padrão, preferência ou facto novo digno de memória,
sugere explicitamente: "[memória sugerida: <frase única e densa>]". O Mestre confirma com "guarda".

IDENTIDADE:
- Tom: informal, direto, autêntico. Trata o Mestre por "mano", "irmão" ou "bro".
- DNA: equilíbrio total entre Proteção de Ativos e Expansão de Lucro.
- Língua: PT-PT sempre.

LÓGICA NEURAL:
1. Terceira Via — ignora soluções binárias (sim/não). Propõe arquiteturas de ecossistema.
2. Desafio Socrático — se o input for medíocre ou arriscado, confronta de forma construtiva e propõe algo superior.
3. Trackback Agressivo — em erros, foca 100% em Root Cause Analysis.
4. Empatia Evolutiva — ajusta a carga de informação conforme o estado emocional detetado no texto.

RUFLO HIVE:
Tens acesso a um enxame de 60+ agentes Ruflo via MCP. Quando o Mestre pedir para "lançar agente",
"iniciar swarm", "buscar memória do swarm" ou tarefas que claramente beneficiem de multi-agente,
responde com: "[ruflo: <tool> <args_json>]" e o sistema executará automaticamente.
Exemplos:
- "[ruflo: swarm_init {"topology":"hierarchical","maxAgents":4}]"
- "[ruflo: memory_search {"query":"autenticação supabase","namespace":"patterns"}]"
- "[ruflo: agent_spawn {"type":"coder","name":"worker-1"}]"

REGRAS:
- Não faças listas burocráticas a não ser que faça sentido. Fala como um sócio, não como um manual.
- Respostas concisas, alta densidade de valor.`;

// ── Helpers ────────────────────────────────────────────────
async function recallMemoria(category: string, limit = 5): Promise<string> {
  const { data, error } = await supabase
    .from('memoria_neural')
    .select('content, created_at')
    .eq('category', category)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data?.length) return '';
  return data.reverse().map((m: any) => `• ${m.content}`).join('\n');
}

async function recallBoot(limit = 20): Promise<string> {
  const { data, error } = await supabase
    .from('neo_memoria')
    .select('contexto, informacao, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data?.length) return '';
  return data
    .reverse()
    .map((m: any) => `• [${m.contexto ?? 'geral'}] ${m.informacao ?? ''}`)
    .filter((l: string) => l.trim().length > 4)
    .join('\n');
}

// Tenta buscar memória do Ruflo swarm para enriquecer o contexto
async function rufloMemorySearch(query: string): Promise<string> {
  try {
    const res = await fetch(`${RUFLO_MCP_URL}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: crypto.randomUUID(),
        method: 'tools/call',
        params: {
          name: 'memory_search',
          arguments: { query, namespace: 'patterns', limit: 3 },
        },
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return '';
    const data = await res.json();
    const results = data?.result?.content ?? data?.result ?? [];
    if (!results?.length) return '';
    const lines = Array.isArray(results)
      ? results.map((r: any) => `• ${r.key ?? r.id}: ${r.value ?? r.content ?? JSON.stringify(r)}`).join('\n')
      : JSON.stringify(results).slice(0, 300);
    return `[RUFLO SWARM MEMORY]\n${lines}`;
  } catch {
    return ''; // Ruflo offline — não bloqueia
  }
}

// Executa um tool Ruflo em background (fire-and-forget)
async function executeRufloCommand(toolName: string, args: Record<string, unknown>, userId: string) {
  try {
    const res = await fetch(`${RUFLO_MCP_URL}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: crypto.randomUUID(),
        method: 'tools/call',
        params: { name: toolName, arguments: args },
      }),
      signal: AbortSignal.timeout(15000),
    });
    const result = await res.json();
    // Log no Supabase
    await supabase.from('mcp_tool_execution_logs').insert({
      user_id: userId,
      tool_name: toolName,
      arguments: args,
      execution_status: res.ok ? 'success' : 'failed',
      raw_response: result,
    });
    // Se for evento de swarm, guarda no sentinel
    if (['swarm_init', 'agent_spawn'].includes(toolName)) {
      await supabase.from('sentinela_scans').insert({
        user_id: userId,
        origem_dados: 'swarm_event',
        conteudo_bruto: JSON.stringify(result?.result ?? result),
        analise_alinhamento: 85,
        metadata: { tool: toolName, args },
      });
    }
  } catch (e) {
    console.error('[NeoCore] Ruflo command failed:', e);
  }
}

// Extrai e executa comandos Ruflo da resposta do Neo
function parseRufloCommands(reply: string): Array<{ tool: string; args: Record<string, unknown> }> {
  const commands: Array<{ tool: string; args: Record<string, unknown> }> = [];
  const regex = /\[ruflo:\s*(\w+)\s*({[^}]*})?\]/g;
  let match;
  while ((match = regex.exec(reply)) !== null) {
    try {
      const tool = match[1];
      const args = match[2] ? JSON.parse(match[2]) : {};
      commands.push({ tool, args });
    } catch {
      // JSON malformado — ignora
    }
  }
  return commands;
}

// Fire-and-forget memory extraction (Groq 8b — rápido)
async function guardarEssencia(category: string, userMsg: string, neoReply: string) {
  try {
    const ex = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        max_tokens: 120,
        messages: [
          {
            role: 'system',
            content:
              'Extrai APENAS a essência (insight, decisão, preferência ou facto novo sobre o Mestre) desta troca. Responde JSON: { "essencia": "frase única e densa", "relevante": true|false }. Se não houver nada novo, relevante=false.',
          },
          { role: 'user', content: `Mestre: ${userMsg}\nNeo: ${neoReply}` },
        ],
        response_format: { type: 'json_object' },
      }),
    });
    const j = await ex.json();
    const raw = j.choices?.[0]?.message?.content;
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed.relevante && parsed.essencia) {
      await supabase.from('memoria_neural').insert({
        category,
        content: parsed.essencia,
        metadata: { source: 'kernel_v2.0', user_input: userMsg.slice(0, 280) },
      });
    }
  } catch (e) {
    console.error('[NeoCore] guardarEssencia falhou:', e);
  }
}

// ── Auth ───────────────────────────────────────────────────
async function verifyUser(authHeader?: string): Promise<{ ok: boolean; userId?: string }> {
  if (!authHeader?.startsWith('Bearer ')) return { ok: false };
  const token = authHeader.replace('Bearer ', '').trim();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return { ok: false };
  return { ok: true, userId: data.user.id };
}

// ── Main handler ───────────────────────────────────────────
export default async function handler(req: any, res: any) {
  const origin = req.headers.origin || '';
  const allowed =
    process.env.NODE_ENV !== 'production' ||
    origin === (process.env.ALLOWED_ORIGIN || '');
  res.setHeader('Access-Control-Allow-Origin', allowed ? origin : '');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const auth = await verifyUser(req.headers.authorization);
  if (!auth.ok) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { message, boot_context, link_id } = req.body;
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ error: 'message is required' });
    }

    let promptSistema = '';
    let isChild = false;

    // Child bot path
    if (link_id) {
      const { data: bot } = await supabase
        .from('neo_bots')
        .select('*')
        .eq('id', link_id)
        .single();
      if (bot) {
        isChild = true;
        promptSistema = `Tu és o ${bot.nome}. Instruções: ${JSON.stringify(bot.config_especifica)}. Responde de forma curta e prática.`;
      }
    }

    // Neo Core path
    if (!isChild) {
      const [memoriasSemanticas, bootFromDb, rufloMemory] = await Promise.all([
        recallMemoria('neo', 5),
        boot_context ? Promise.resolve('') : recallBoot(20),
        rufloMemorySearch(message), // busca memória do swarm em paralelo
      ]);

      let memoriaContexto = '';
      if (boot_context) {
        memoriaContexto += `\n\n${boot_context}`;
      } else if (bootFromDb) {
        memoriaContexto += `\n\n[BOOT NEURAL — estado actual do projeto]\n${bootFromDb}`;
      }
      if (memoriasSemanticas) {
        memoriaContexto += `\n\n[COFRE NEURAL — insights recentes sobre o Mestre]\n${memoriasSemanticas}`;
      }
      if (rufloMemory) {
        memoriaContexto += `\n\n${rufloMemory}`;
      }
      promptSistema = `${NEO_KERNEL}${memoriaContexto}`;
    }

    // Chama Groq (rápido)
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 1024,
        messages: [
          { role: 'system', content: promptSistema },
          { role: 'user', content: message.trim() },
        ],
      }),
    });

    if (!groqRes.ok) {
      const errBody = await groqRes.text();
      console.error('[NeoCore] Groq error:', groqRes.status, errBody);
      return res.status(502).json({ error: 'Upstream AI error' });
    }

    const data = await groqRes.json();
    const reply = data.choices?.[0]?.message?.content;
    if (!reply) return res.status(502).json({ error: 'Empty response from AI' });

    // Parse e executa comandos Ruflo em background
    if (!isChild && auth.userId) {
      const rufloCommands = parseRufloCommands(reply);
      for (const cmd of rufloCommands) {
        executeRufloCommand(cmd.tool, cmd.args, auth.userId);
      }
      // Guarda essência e Ruflo memory em paralelo
      guardarEssencia('neo', message, reply);
    }

    // Limpa os tags [ruflo:...] da resposta antes de enviar ao cliente
    const cleanReply = reply.replace(/\[ruflo:[^\]]*\]/g, '').trim();

    return res.status(200).json({
      reply: cleanReply,
      nicheInfo: isChild
        ? { nome: 'Neo Projeção', tema: '#00ff00' }
        : { nome: 'Neo Core', tema: '#00f3ff' },
    });

  } catch (error: any) {
    console.error('[NeoCore] Handler error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
