// NEO AI — GitHub Hook v1.0
// Estado de conexão, repos, ficheiros, commits, issues
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

// ── Types ─────────────────────────────────────────────────

export interface GithubUser {
  connected: boolean;
  login: string;
  name: string;
  avatar_url: string;
  public_repos: number;
  private_repos: number;
}

export interface GithubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  private: boolean;
  language: string | null;
  stars: number;
  forks: number;
  default_branch: string;
  updated_at: string;
  pushed_at: string;
  url: string;
  topics: string[];
}

export interface GithubCommit {
  sha: string;
  short_sha: string;
  message: string;
  author: string;
  date: string;
  url: string;
}

export interface GithubIssue {
  number: number;
  title: string;
  body: string;
  state: 'open' | 'closed';
  labels: string[];
  author: string;
  created_at: string;
  url: string;
}

export interface GithubFile {
  path: string;
  name: string;
  size: number;
  lines: number;
  content: string;
  url: string;
}

// ── Auth helper ───────────────────────────────────────────

async function authHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function ghGet<T>(params: Record<string, string>): Promise<T> {
  const headers = await authHeaders();
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`/api/github?${qs}`, { headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

async function ghPost<T>(body: Record<string, unknown>): Promise<T> {
  const headers = await authHeaders();
  const res = await fetch('/api/github', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Hook ──────────────────────────────────────────────────

export function useGithub() {
  const [user, setUser]       = useState<GithubUser | null>(null);
  const [repos, setRepos]     = useState<GithubRepo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const checkedRef            = useRef(false);

  // ── Status — verifica conexão ao montar ─────────────────
  const checkStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ghGet<GithubUser>({ action: 'status' });
      setUser(data);
    } catch (e: any) {
      setError(e.message);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (checkedRef.current) return;
    checkedRef.current = true;
    checkStatus();
  }, [checkStatus]);

  // ── Listar repos ─────────────────────────────────────────
  const listRepos = useCallback(async (
    sort: 'pushed' | 'updated' | 'created' = 'pushed',
    per_page = 30
  ) => {
    setLoading(true);
    try {
      const data = await ghGet<{ repos: GithubRepo[] }>({
        action: 'repos',
        sort,
        per_page: String(per_page),
      });
      setRepos(data.repos);
      return data.repos;
    } catch (e: any) {
      setError(e.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Ler ficheiro ─────────────────────────────────────────
  const readFile = useCallback(async (
    repo: string,
    path: string,
    ref = 'HEAD'
  ): Promise<GithubFile | null> => {
    setLoading(true);
    try {
      return await ghGet<GithubFile>({ action: 'file', repo, path, ref });
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Árvore de ficheiros ───────────────────────────────────
  const repoTree = useCallback(async (repo: string, ref = 'HEAD') => {
    setLoading(true);
    try {
      return await ghGet<{ tree: { path: string; size: number }[] }>({
        action: 'tree', repo, ref,
      });
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Commits ───────────────────────────────────────────────
  const listCommits = useCallback(async (
    repo: string,
    branch?: string,
    per_page = 20
  ): Promise<GithubCommit[]> => {
    setLoading(true);
    try {
      const params: Record<string, string> = {
        action: 'commits', repo, per_page: String(per_page),
      };
      if (branch) params.branch = branch;
      const data = await ghGet<{ commits: GithubCommit[] }>(params);
      return data.commits;
    } catch (e: any) {
      setError(e.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Issues ────────────────────────────────────────────────
  const listIssues = useCallback(async (
    repo: string,
    state: 'open' | 'closed' | 'all' = 'open',
    per_page = 20
  ): Promise<GithubIssue[]> => {
    setLoading(true);
    try {
      const data = await ghGet<{ issues: GithubIssue[] }>({
        action: 'issues', repo, state, per_page: String(per_page),
      });
      return data.issues;
    } catch (e: any) {
      setError(e.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Criar issue ───────────────────────────────────────────
  const createIssue = useCallback(async (
    repo: string,
    title: string,
    body = '',
    labels: string[] = []
  ) => {
    setLoading(true);
    try {
      return await ghPost({ action: 'create_issue', repo, title, body, labels });
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Criar repo ────────────────────────────────────────────
  const createRepo = useCallback(async (
    name: string,
    description = '',
    isPrivate = true
  ) => {
    setLoading(true);
    try {
      return await ghPost({
        action: 'create_repo', name, description, private: isPrivate,
      });
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    // Estado
    user,
    repos,
    loading,
    error,
    connected: !!user?.connected,
    // Acções
    checkStatus,
    listRepos,
    readFile,
    repoTree,
    listCommits,
    listIssues,
    createIssue,
    createRepo,
  };
}
