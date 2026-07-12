-- RLS para memoria_neural (Cofre Neural)
ALTER TABLE public.memoria_neural ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read memoria"
ON public.memoria_neural FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated can insert memoria"
ON public.memoria_neural FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated can update memoria"
ON public.memoria_neural FOR UPDATE
TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated can delete memoria"
ON public.memoria_neural FOR DELETE
TO authenticated
USING (true);

-- Service role (backend /api/chat) bypassa RLS automaticamente, mas garantimos índice
CREATE INDEX IF NOT EXISTS idx_memoria_neural_category_created 
ON public.memoria_neural(category, created_at DESC);