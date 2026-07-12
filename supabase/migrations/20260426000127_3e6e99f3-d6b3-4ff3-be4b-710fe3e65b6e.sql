-- fardas_config: substituir política restritiva por leitura pública + escrita autenticada
DROP POLICY IF EXISTS "Only authenticated can read/write fardas" ON public.fardas_config;

CREATE POLICY "Anyone can read fardas"
ON public.fardas_config
FOR SELECT
USING (true);

CREATE POLICY "Authenticated can insert fardas"
ON public.fardas_config
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated can update fardas"
ON public.fardas_config
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Authenticated can delete fardas"
ON public.fardas_config
FOR DELETE
TO authenticated
USING (true);

-- conexoes_vendas: garantir RLS + políticas para Kill Switch
ALTER TABLE public.conexoes_vendas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read connections"
ON public.conexoes_vendas
FOR SELECT
USING (true);

CREATE POLICY "Authenticated can insert connections"
ON public.conexoes_vendas
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated can update connections"
ON public.conexoes_vendas
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Authenticated can delete connections"
ON public.conexoes_vendas
FOR DELETE
TO authenticated
USING (true);