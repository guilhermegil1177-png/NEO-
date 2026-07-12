-- NEO AI v2 — Tabelas em falta para o blueprint completo

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Fila Cloud-Edge para OpenJarvis daemon
CREATE TABLE IF NOT EXISTS public.openjarvis_queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tarefa TEXT NOT NULL,
    payload_local JSONB DEFAULT '{}'::jsonb,
    status VARCHAR(20) DEFAULT 'pending' NOT NULL,
    prioridade INTEGER DEFAULT 5,
    executado_em TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.openjarvis_queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Sovereign access openjarvis_queue" ON public.openjarvis_queue
  USING (true) WITH CHECK (true);

-- Logs do pipeline do General
CREATE TABLE IF NOT EXISTS public.pipeline_execucao (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    prompt_origem_id UUID,
    etapa VARCHAR(50) NOT NULL,
    status_etapa VARCHAR(20) NOT NULL,
    motor VARCHAR(30) DEFAULT 'general',
    persona_ativa VARCHAR(100),
    payload_json JSONB DEFAULT '{}'::jsonb,
    logs_texto TEXT,
    duracao_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.pipeline_execucao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Sovereign access pipeline_execucao" ON public.pipeline_execucao
  USING (true) WITH CHECK (true);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_openjarvis_status ON public.openjarvis_queue(status);
CREATE INDEX IF NOT EXISTS idx_openjarvis_created ON public.openjarvis_queue(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pipeline_created ON public.pipeline_execucao(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pipeline_motor ON public.pipeline_execucao(motor);
