ALTER TABLE public.jarvis_memoria RENAME TO neo_memoria;

DROP POLICY IF EXISTS "Only authenticated can manage memory" ON public.neo_memoria;

CREATE POLICY "Only authenticated can manage neo memory"
ON public.neo_memoria
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);