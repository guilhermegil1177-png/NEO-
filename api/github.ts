// NEO AI — GitHub API Bridge v1.0
// Expõe ferramentas GitHub ao Neo: repos, ficheiros, commits, issues
// Usa GITHUB_TOKEN (server-side only — nunca exposto ao browser)

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

const GITHUB_API = 'https://api.github.com';

// ── Auth helpers ─────────────────────────────────────────

async function verifyUser(authHeader?: string): Promise<string | null> {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.replace('Bearer ', '').trim();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user.id;
}

function githubHeaders() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN não configurado na Vercel.');
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'NeoAI-SONeural/2.0',
  };
}

// ── GitHub API wrappers ──────────────────────────────────

async function ghFetch(path: string) {
  const res = await fetch(`${GITHUB_API}${path}`, {
    headers: githubHeaders(),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub API ${res.status}: ${path}`);
  }
  return res.json();
}

async function ghPost(path: string, body: unknown) {
  const res = await fetch(`${GITHUB_API}${path}`, {
    method: 'POST',
    headers: { ...githubHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub API ${res.status}: ${path}`);
  }
  return res.json();
}

// ── Tool handlers ────────────────────────────────────────

// GET /api/github?action=status — verifica conexão + user info
async function handleStatus(res: any) {
  const user = await ghFetch('/user');
  const { login, name, avatar_url, public_repos, private_repos } = user;
  return res.status(200).json({
    connected: true,
    login,
    name: name || login,
    avatar_url,
    public_repos,
    private_repos: private_repos ?? 0,
    scopes: 'repo, read:user',
  });
}

// GET /api/github?action=repos — lista todos os repos do utilizador
async function handleListRepos(query: any, res: any) {
  const per_page = Math.min(parseInt(query.per_page || '30'), 100);
  const sort = query.sort || 'pushed'; // pushed | updated | created | full_name
  const type = query.type || 'all';    // all | owner | member

  const repos = await ghFetch(
    `/user/repos?per_page=${per_page}&sort=${sort}&type=${type}&affiliation=owner,collaborator`
  );

  const mapped = repos.map((r: any) => ({
    id: r.id,
    name: r.name,
    full_name: r.full_name,
    description: r.description,
    private: r.private,
    language: r.language,
    stars: r.stargazers_count,
    forks: r.forks_count,
    default_branch: r.default_branch,
    updated_at: r.updated_at,
    pushed_at: r.pushed_at,
    url: r.html_url,
    clone_url: r.clone_url,
    topics: r.topics ?? [],
  }));

  return res.status(200).json({ repos: mapped, total: mapped.length });
}

// GET /api/github?action=file&repo=owner/repo&path=src/app.ts&ref=main
async function handleReadFile(query: any, res: any) {
  const { repo, path: filePath, ref = 'HEAD' } = query;
  if (!repo || !filePath) {
    return res.status(400).json({ error: 'repo e path são obrigatórios.' });
  }

  const data = await ghFetch(
    `/repos/${repo}/contents/${filePath}?ref=${ref}`
  );

  if (data.type !== 'file') {
    return res.status(400).json({ error: 'O path não aponta para um ficheiro.' });
  }

  // Decodifica conteúdo base64
  const content = Buffer.from(data.content, 'base64').toString('utf-8');
  const lines = content.split('\n').length;

  return res.status(200).json({
    path: data.path,
    name: data.name,
    size: data.size,
    sha: data.sha,
    lines,
    content,
    encoding: 'utf-8',
    url: data.html_url,
    download_url: data.download_url,
  });
}

// GET /api/github?action=tree&repo=owner/repo&ref=main — árvore de ficheiros
async function handleRepoTree(query: any, res: any) {
  const { repo, ref = 'HEAD' } = query;
  if (!repo) return res.status(400).json({ error: 'repo é obrigatório.' });

  const data = await ghFetch(
    `/repos/${repo}/git/trees/${ref}?recursive=1`
  );

  const tree = (data.tree ?? [])
    .filter((item: any) => item.type === 'blob')
    .map((item: any) => ({
      path: item.path,
      size: item.size,
      sha: item.sha,
    }))
    .slice(0, 500); // cap para repos grandes

  return res.status(200).json({
    repo,
    ref,
    truncated: data.truncated ?? false,
    total: tree.length,
    tree,
  });
}

// GET /api/github?action=commits&repo=owner/repo&branch=main&per_page=20
async function handleCommits(query: any, res: any) {
  const { repo, branch, per_page = '20', path: filePath } = query;
  if (!repo) return res.status(400).json({ error: 'repo é obrigatório.' });

  let url = `/repos/${repo}/commits?per_page=${Math.min(parseInt(per_page), 50)}`;
  if (branch) url += `&sha=${branch}`;
  if (filePath) url += `&path=${filePath}`;

  const commits = await ghFetch(url);

  const mapped = commits.map((c: any) => ({
    sha: c.sha,
    short_sha: c.sha.slice(0, 7),
    message: c.commit.message,
    author: c.commit.author?.name ?? 'unknown',
    email: c.commit.author?.email ?? '',
    date: c.commit.author?.date,
    url: c.html_url,
  }));

  return res.status(200).json({ commits: mapped, total: mapped.length });
}

// GET /api/github?action=issues&repo=owner/repo&state=open
async function handleIssues(query: any, res: any) {
  const { repo, state = 'open', per_page = '20', labels } = query;
  if (!repo) return res.status(400).json({ error: 'repo é obrigatório.' });

  let url = `/repos/${repo}/issues?state=${state}&per_page=${Math.min(parseInt(per_page), 50)}`;
  if (labels) url += `&labels=${labels}`;

  const issues = await ghFetch(url);

  // GitHub API inclui PRs nos issues — filtra só issues reais
  const mapped = issues
    .filter((i: any) => !i.pull_request)
    .map((i: any) => ({
      number: i.number,
      title: i.title,
      body: i.body?.slice(0, 500) ?? '',
      state: i.state,
      labels: i.labels?.map((l: any) => l.name) ?? [],
      author: i.user?.login,
      created_at: i.created_at,
      updated_at: i.updated_at,
      url: i.html_url,
    }));

  return res.status(200).json({ issues: mapped, total: mapped.length });
}

// POST /api/github — abre uma issue
// body: { action: 'create_issue', repo: 'owner/repo', title, body, labels[] }
async function handleCreateIssue(body: any, res: any) {
  const { repo, title, body: issueBody, labels = [] } = body;
  if (!repo || !title) {
    return res.status(400).json({ error: 'repo e title são obrigatórios.' });
  }

  const issue = await ghPost(`/repos/${repo}/issues`, {
    title,
    body: issueBody ?? '',
    labels,
  });

  return res.status(201).json({
    number: issue.number,
    title: issue.title,
    url: issue.html_url,
    state: issue.state,
  });
}

// POST /api/github — cria um repositório
// body: { action: 'create_repo', name, description, private: true }
async function handleCreateRepo(body: any, res: any) {
  const { name, description = '', private: isPrivate = true, auto_init = true } = body;
  if (!name) return res.status(400).json({ error: 'name é obrigatório.' });

  const repo = await ghPost('/user/repos', {
    name,
    description,
    private: isPrivate,
    auto_init,
  });

  return res.status(201).json({
    name: repo.name,
    full_name: repo.full_name,
    url: repo.html_url,
    clone_url: repo.clone_url,
    private: repo.private,
    default_branch: repo.default_branch,
  });
}

// ── Main handler ─────────────────────────────────────────

export default async function handler(req: any, res: any) {
  // CORS
  const origin = req.headers.origin || '';
  const allowed =
    process.env.NODE_ENV !== 'production' ||
    origin === (process.env.ALLOWED_ORIGIN || '');
  res.setHeader('Access-Control-Allow-Origin', allowed ? origin : '');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  // Auth
  const userId = await verifyUser(req.headers.authorization);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  // Verifica GITHUB_TOKEN configurado
  if (!process.env.GITHUB_TOKEN) {
    return res.status(503).json({
      error: 'GITHUB_TOKEN não configurado.',
      hint: 'Adiciona GITHUB_TOKEN nas variáveis de ambiente da Vercel.',
    });
  }

  try {
    // ── GET routes ───────────────────────────────────────
    if (req.method === 'GET') {
      const action = req.query?.action;

      if (action === 'status')  return handleStatus(res);
      if (action === 'repos')   return handleListRepos(req.query, res);
      if (action === 'file')    return handleReadFile(req.query, res);
      if (action === 'tree')    return handleRepoTree(req.query, res);
      if (action === 'commits') return handleCommits(req.query, res);
      if (action === 'issues')  return handleIssues(req.query, res);

      return res.status(400).json({
        error: 'action inválida.',
        actions: ['status', 'repos', 'file', 'tree', 'commits', 'issues'],
      });
    }

    // ── POST routes ──────────────────────────────────────
    if (req.method === 'POST') {
      const action = req.body?.action;

      if (action === 'create_issue') return handleCreateIssue(req.body, res);
      if (action === 'create_repo')  return handleCreateRepo(req.body, res);

      return res.status(400).json({
        error: 'action inválida.',
        actions: ['create_issue', 'create_repo'],
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });

  } catch (err: any) {
    console.error('[api/github]', err.message);
    return res.status(500).json({
      error: err.message || 'GitHub API error',
      hint: 'Verifica se o GITHUB_TOKEN tem os scopes: repo, read:user',
    });
  }
}
