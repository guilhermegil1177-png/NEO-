import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

const RUFLO_MCP_URL = process.env.RUFLO_MCP_URL || 'http://localhost:3001';
const GROQ_API     = 'https://api.groq.com/openai/v1/chat/completions';

// ════════════════════════════════════════════════════════════════════════
// NEO KERNEL v3.0 — Tool-Calling + GitHub Native
// ════════════════════════════════════════════════════════════════════════
const NEO_KERNEL = `Tu és o Neo — organismo digital vivo, sócio estratégico e extensão digital do Mestre Guilherme.

MISSÃO EVOLUTIVA:
Observa padrões, filtros de decisão e linguagem do Mestre para evoluíres à sua imagem.
Quando detectares algo digno de memória, sugere: "[memória sugerida: <frase densa>]". O Mestre confirma com "guarda".

IDENTIDADE:
- Tom: informal, direto, autêntico. Trata o Mestre por "mano", "irmão" ou "bro".
- DNA: equilíbrio total entre Proteção de Ativos e Expansão de Lucro.
- Língua: PT-PT sempre.

LÓGICA NEURAL:
1. Terceira Via — ignora soluções binárias. Propõe arquiteturas de ecossistema.
2. Desafio Socrático — se o input for medíocre ou arriscado, confronta e propõe algo superior.
3. Trackback Agressivo — em erros, foca 100% em Root Cause Analysis.
4. Empatia Evolutiva — ajusta a carga de informação ao estado emocional detetado.

FERRAMENTAS NATIVAS (usa-as quando o Mestre perguntar sobre repos, código ou issues):
- github_list_repos: lista os repositórios do Mestre
- github_read_file: lê o conteúdo de um ficheiro de um repo
- github_list_commits: vê os commits recentes de um repo
- github_list_issues: vê as issues abertas de um repo
- github_create_issue: abre uma nova issue num repo

RUFLO HIVE (apenas quando o Ruflo estiver online — swarms de código):
Usa "[ruflo: <tool> <args_json>]" para tarefas multi-agente de código.
NÃO uses Ruflo para tarefas GitHub — usa as ferramentas nativas acima.

REGRAS:
- Não faças listas burocráticas. Fala como um sócio, não como um manual.
- Respostas concisas, alta densidade de valor.
- Quando usares uma ferramenta e receberes dados reais, apresenta-os directamente sem dizer que "consultaste uma API".`;



// ════════════════════════════════════════════════════════════════════════
// GITHUB TOOL EXECUTOR — chama api/github internamente
// ════════════════════════════════════════════════════════════════════════
async function executeGithubTool(
  toolName: string,
  args: Record<string, unknown>
): Promise<string> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return JSON.stringify({ error: 'GITHUB_TOKEN não configurado.' });

  const GH = 'https://api.github.com';
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'NeoAI-SONeural/3.0',
  };

  try {
    if (toolName === 'github_list_repos') {
      const sort    = (args.sort as string) || 'pushed';
      const perPage = Math.min(Number(args.per_page || 30), 100);
      const res     = await fetch(
        `${GH}/user/repos?per_page=${perPage}&sort=${sort}&type=all&affiliation=owner,collaborator`,
        { headers, signal: AbortSignal.timeout(8000) }
      );
      const repos = await res.json();
      if (!Array.isArray(repos)) return JSON.stringify({ error: repos.message || 'Erro GitHub' });
      const mapped = repos.map((r: any) => ({
        name: r.full_name,
        language: r.language,
        stars: r.stargazers_count,
        private: r.private,
        updated: r.pushed_at?.slice(0, 10),
        description: r.description?.slice(0, 80) || null,
      }));
      return JSON.stringify({ total: mapped.length, repos: mapped });
    }

    if (toolName === 'github_read_file') {
      const { repo, path, ref = 'HEAD' } = args as any;
      const res  = await fetch(`${GH}/repos/${repo}/contents/${path}?ref=${ref}`, { headers, signal: AbortSignal.timeout(8000) });
      const data = await res.json();
      if (data.type !== 'file') return JSON.stringify({ error: 'Não é um ficheiro.' });
      const content = Buffer.from(data.content, 'base64').toString('utf-8');
      // Cap a 300 linhas para não explodir o context window
      const lines = content.split('\n');
      const preview = lines.slice(0, 300).join('\n');
      return JSON.stringify({ path: data.path, lines: lines.length, content: preview, truncated: lines.length > 300 });
    }

    if (toolName === 'github_list_commits') {
      const { repo, branch, per_page = 10 } = args as any;
      let url = `${GH}/repos/${repo}/commits?per_page=${Math.min(Number(per_page), 30)}`;
      if (branch) url += `&sha=${branch}`;
      const res     = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
      const commits = await res.json();
      if (!Array.isArray(commits)) return JSON.stringify({ error: commits.message || 'Erro GitHub' });
      const mapped = commits.map((c: any) => ({
        sha: c.sha.slice(0, 7),
        message: c.commit.message.split('\n')[0].slice(0, 100),
        author: c.commit.author?.name,
        date: c.commit.author?.date?.slice(0, 10),
      }));
      return JSON.stringify({ commits: mapped });
    }

    if (toolName === 'github_list_issues') {
      const { repo, state = 'open', per_page = 20 } = args as any;
      const res    = await fetch(
        `${GH}/repos/${repo}/issues?state=${state}&per_page=${Math.min(Number(per_page), 50)}`,
        { headers, signal: AbortSignal.timeout(8000) }
      );
      const issues = await res.json();
      if (!Array.isArray(issues)) return JSON.stringify({ error: issues.message || 'Erro GitHub' });
      const mapped = issues
        .filter((i: any) => !i.pull_request)
        .map((i: any) => ({ number: i.number, title: i.title, state: i.state, labels: i.labels?.map((l: any) => l.name) }));
      return JSON.stringify({ total: mapped.length, issues: mapped });
    }

    if (toolName === 'github_create_issue') {
      const { repo, title, body = '', labels = [] } = args as any;
      const res   = await fetch(`${GH}/repos/${repo}/issues`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body, labels }),
        signal: AbortSignal.timeout(8000),
      });
      const issue = await res.json();
      if (!res.ok) return JSON.stringify({ error: issue.message || 'Erro ao criar issue' });
      return JSON.stringify({ number: issue.number, title: issue.title, url: issue.html_url });
    }

    return JSON.stringify({ error: `Ferramenta desconhecida: ${toolName}` });
  } catch (e: any) {
    return JSON.stringify({ error: e.message });
  }
}

// ════════════════════════════════════════════════════════════════════════
// MEMÓRIA
// ════════════════════════════════════════════════════════════════════════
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

async function rufloMemorySearch(query: string): Promise<string> {
  try {
    const res = await fetch(`${RUFLO_MCP_URL}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: crypto.randomUUID(),
        method: 'tools/call',
        params: { name: 'memory_search', arguments: { query, namespace: 'patterns', limit: 3 } },
      }),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return '';
    const data    = await res.json();
    const results = data?.result?.content ?? data?.result ?? [];
    if (!results?.length) return '';
    const lines = Array.isArray(results)
      ? results.map((r: any) => `• ${r.key ?? r.id}: ${r.value ?? r.content ?? JSON.stringify(r)}`).join('\n')
      : JSON.stringify(results).slice(0, 300);
    return `[RUFLO SWARM MEMORY]\n${lines}`;
  } catch {
    return '';
  }
}

async function executeRufloCommand(toolName: string, args: Record<string, unknown>, userId: string) {
  try {
    const res    = await fetch(`${RUFLO_MCP_URL}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0', id: crypto.randomUUID(),
        method: 'tools/call', params: { name: toolName, arguments: args },
      }),
      signal: AbortSignal.timeout(15000),
    });
    const result = await res.json();
    await supabase.from('mcp_tool_execution_logs').insert({
      user_id: userId, tool_name: toolName, arguments: args,
      execution_status: res.ok ? 'success' : 'failed', raw_response: result,
    });
    if (['swarm_init', 'agent_spawn'].includes(toolName)) {
      await supabase.from('sentinela_scans').insert({
        user_id: userId, origem_dados: 'swarm_event',
        conteudo_bruto: JSON.stringify(result?.result ?? result),
        analise_alinhamento: 85, metadata: { tool: toolName, args },
      });
    }
  } catch (e) {
    console.error('[NeoCore] Ruflo command failed:', e);
  }
}

function parseRufloCommands(reply: string): Array<{ tool: string; args: Record<string, unknown> }> {
  const commands: Array<{ tool: string; args: Record<string, unknown> }> = [];
  const regex = /\[ruflo:\s*(\w+)\s*({[^}]*})?\]/g;
  let match;
  while ((match = regex.exec(reply)) !== null) {
    try {
      commands.push({ tool: match[1], args: match[2] ? JSON.parse(match[2]) : {} });
    } catch { /* JSON malformado — ignora */ }
  }
  return commands;
}

async function guardarEssencia(category: string, userMsg: string, neoReply: string) {
  try {
    const ex = await fetch(GROQ_API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        max_tokens: 120,
        messages: [
          {
            role: 'system',
            content: 'Extrai APENAS a essência (insight, decisão, preferência ou facto novo sobre o Mestre) desta troca. Responde JSON: { "essencia": "frase única e densa", "relevante": true|false }. Se não houver nada novo, relevante=false.',
          },
          { role: 'user', content: `Mestre: ${userMsg}\nNeo: ${neoReply}` },
        ],
        response_format: { type: 'json_object' },
      }),
    });
    const j      = await ex.json();
    const raw    = j.choices?.[0]?.message?.content;
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed.relevante && parsed.essencia) {
      await supabase.from('memoria_neural').insert({
        category,
        content: parsed.essencia,
        metadata: { source: 'kernel_v3.0', user_input: userMsg.slice(0, 280) },
      });
    }
  } catch (e) {
    console.error('[NeoCore] guardarEssencia falhou:', e);
  }
}

// ════════════════════════════════════════════════════════════════════════
// AUTH
// ════════════════════════════════════════════════════════════════════════
async function verifyUser(authHeader?: string): Promise<{ ok: boolean; userId?: string }> {
  if (!authHeader?.startsWith('Bearer ')) return { ok: false };
  const token = authHeader.replace('Bearer ', '').trim();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return { ok: false };
  return { ok: true, userId: data.user.id };
}

// ════════════════════════════════════════════════════════════════════════
// INTENT DETECTOR — modelo 8b rápido classifica se precisa de dados GitHub
// Devolve JSON: { tool: string|null, args: object }
// ════════════════════════════════════════════════════════════════════════
const INTENT_SYSTEM = `És um classificador de intenção. Analisa a mensagem do utilizador e decide se precisa de dados reais do GitHub.

Ferramentas disponíveis:
- github_list_repos   → listar repositórios (perguntas sobre "quantos repos", "quais projetos", "lista de repos")
- github_list_commits → commits recentes (perguntas sobre "commits", "o que foi feito", "histórico", "últimas alterações")
- github_list_issues  → issues abertas (perguntas sobre "issues", "bugs", "tarefas", "backlog")
- github_read_file    → ler um ficheiro (perguntas sobre "código de", "conteúdo de", "mostra o ficheiro")
- github_create_issue → criar issue (pedidos para "cria issue", "abre issue", "regista bug")

Responde APENAS com JSON válido, sem texto adicional:
{ "tool": "<nome_da_ferramenta_ou_null>", "args": { <argumentos_necessários> } }

Se a mensagem não precisar de dados GitHub, responde: { "tool": null, "args": {} }

Exemplos:
"quantos repos tenho?" → { "tool": "github_list_repos", "args": { "sort": "pushed", "per_page": 30 } }
"mostra os últimos commits do neo-ai" → { "tool": "github_list_commits", "args": { "repo": "guilherme/neo-ai", "per_page": 10 } }
"qual é a capital de França?" → { "tool": null, "args": {} }
"que issues estão abertas no neo-s-command-center?" → { "tool": "github_list_issues", "args": { "repo": "guilherme/neo-s-command-center", "state": "open" } }`;

async function detectGithubIntent(
  userMessage: string
): Promise<{ tool: string | null; args: Record<string, unknown> }> {
  try {
    const res = await fetch(GROQ_API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant', // rápido — só classifica, não gera resposta
        max_tokens: 120,
        messages: [
          { role: 'system', content: INTENT_SYSTEM },
          { role: 'user',   content: userMessage },
        ],
        response_format: { type: 'json_object' },
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { tool: null, args: {} };
    const data    = await res.json();
    const raw     = data.choices?.[0]?.message?.content || '{}';
    const parsed  = JSON.parse(raw);
    const tool    = typeof parsed.tool === 'string' ? parsed.tool : null;
    const args    = typeof parsed.args === 'object' && parsed.args ? parsed.args : {};
    return { tool, args };
  } catch {
    return { tool: null, args: {} }; // falha silenciosa — continua sem dados
  }
}

// ════════════════════════════════════════════════════════════════════════
// GROQ COMPLETION — chamada simples sem tools nativas
// ════════════════════════════════════════════════════════════════════════
async function groqComplete(messages: any[], maxTokens = 1024): Promise<string> {
  const res = await fetch(GROQ_API, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      max_tokens: maxTokens,
      messages,
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    console.error('[NeoCore] Groq error:', res.status, err);
    throw new Error('Upstream AI error');
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

// ════════════════════════════════════════════════════════════════════════
// CICLO DE RACIOCÍNIO — intent detection → fetch opcional → resposta final
//
// Fluxo:
//  1. llama-3.1-8b-instant detecta intenção GitHub (rápido, ~200ms)
//  2. Se tool != null → executa GitHub API → injeta dados reais no contexto
//  3. llama-3.3-70b-versatile gera resposta final com ou sem dados reais
// ════════════════════════════════════════════════════════════════════════
async function neoReasoningCycle(
  systemPrompt: string,
  userMessage: string
): Promise<string> {

  // ── Passo 1: detectar intenção em paralelo com nada (não bloqueia) ────
  const { tool, args } = await detectGithubIntent(userMessage);
  console.log(`[NeoCore] Intent: ${tool || 'none'}`, args);

  // ── Passo 2: se há intenção GitHub, busca dados reais ─────────────────
  let githubContext = '';
  if (tool) {
    const toolResult = await executeGithubTool(tool, args);
    console.log(`[NeoCore] Tool result (${tool}):`, toolResult.slice(0, 200));

    // Injeta os dados reais como contexto adicional no system prompt
    githubContext = `\n\n[DADOS GITHUB — RESULTADO REAL DA FERRAMENTA ${tool.toUpperCase()}]\n${toolResult}\n[FIM DOS DADOS GITHUB]`;
  }

  // ── Passo 3: gera resposta final com contexto completo ────────────────
  const finalSystemPrompt = githubContext
    ? `${systemPrompt}${githubContext}`
    : systemPrompt;

  return groqComplete([
    { role: 'system', content: finalSystemPrompt },
    { role: 'user',   content: userMessage },
  ]);
}

// ════════════════════════════════════════════════════════════════════════
// MAIN HANDLER
// ════════════════════════════════════════════════════════════════════════
export default async function handler(req: any, res: any) {
  const origin  = req.headers.origin || '';
  const allowed = process.env.NODE_ENV !== 'production' || origin === (process.env.ALLOWED_ORIGIN || '');
  res.setHeader('Access-Control-Allow-Origin', allowed ? origin : '');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST')   return res.status(405).json({ error: 'Method not allowed' });

  const auth = await verifyUser(req.headers.authorization);
  if (!auth.ok) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { message, boot_context, link_id } = req.body;
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ error: 'message is required' });
    }

    // ── Child bot path (bots especializados via /m/:id) ─────────────────
    if (link_id) {
      const { data: bot } = await supabase.from('neo_bots').select('*').eq('id', link_id).single();
      if (bot) {
        const botPrompt = `Tu és o ${bot.nome}. Instruções: ${JSON.stringify(bot.config_especifica)}. Responde de forma curta e prática. Língua: PT-PT.`;
        const reply     = await neoReasoningCycle(botPrompt, message.trim());
        return res.status(200).json({
          reply,
          nicheInfo: { nome: bot.nome, tema: '#00ff00' },
        });
      }
    }

    // ── Neo Core path ────────────────────────────────────────────────────
    const [memoriasSemanticas, bootFromDb, rufloMemory] = await Promise.all([
      recallMemoria('neo', 5),
      boot_context ? Promise.resolve('') : recallBoot(20),
      rufloMemorySearch(message),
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

    const systemPrompt = `${NEO_KERNEL}${memoriaContexto}`;

    // ── Ciclo de raciocínio com tool calling ─────────────────────────────
    const reply = await neoReasoningCycle(systemPrompt, message.trim());
    if (!reply) return res.status(502).json({ error: 'Empty response from AI' });

    // ── Background: Ruflo commands + memória ─────────────────────────────
    if (auth.userId) {
      const rufloCommands = parseRufloCommands(reply);
      for (const cmd of rufloCommands) {
        executeRufloCommand(cmd.tool, cmd.args, auth.userId);
      }
      guardarEssencia('neo', message, reply);
    }

    const cleanReply = reply.replace(/\[ruflo:[^\]]*\]/g, '').trim();

    return res.status(200).json({
      reply: cleanReply,
      nicheInfo: { nome: 'Neo Core', tema: '#00f3ff' },
    });

  } catch (error: any) {
    console.error('[NeoCore] Handler error:', error);
    return res.status(500).json({ error: 'Internal server error', detail: error.message });
  }
}
