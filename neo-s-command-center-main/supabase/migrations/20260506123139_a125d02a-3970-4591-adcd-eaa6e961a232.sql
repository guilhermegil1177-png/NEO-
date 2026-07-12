-- Financial snapshots (mensal): saldo + meta
CREATE TABLE public.financial_snapshots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  ref_month DATE NOT NULL,        -- primeiro dia do mês
  saldo NUMERIC NOT NULL DEFAULT 0,
  meta NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, ref_month)
);

ALTER TABLE public.financial_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own financial snapshots"
ON public.financial_snapshots FOR SELECT
TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users insert own financial snapshots"
ON public.financial_snapshots FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own financial snapshots"
ON public.financial_snapshots FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own financial snapshots"
ON public.financial_snapshots FOR DELETE
TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_fin_user_month ON public.financial_snapshots(user_id, ref_month);

-- Work log: dias marcados
CREATE TABLE public.work_log_days (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  log_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, log_date)
);

ALTER TABLE public.work_log_days ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own work log"
ON public.work_log_days FOR SELECT
TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users insert own work log"
ON public.work_log_days FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own work log"
ON public.work_log_days FOR DELETE
TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_wlog_user_date ON public.work_log_days(user_id, log_date);

-- Trigger updated_at
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

CREATE TRIGGER fin_snapshots_touch
BEFORE UPDATE ON public.financial_snapshots
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();