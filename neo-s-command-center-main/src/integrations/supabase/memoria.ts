import { supabase } from "./client";

/** Read the 5 most recent neural memories (newest last). */
export async function getLatestMemories(): Promise<string> {
  const { data, error } = await supabase
    .from('memoria_neural')
    .select('content, created_at')
    .order('created_at', { ascending: false })
    .limit(5);

  if (error || !data) return "Sem memórias recentes.";
  return data.map(m => `[${m.created_at}]: ${m.content}`).join("\n");
}

/** Persist a new memory entry. */
export async function saveMemory(content: string, category = 'neo'): Promise<void> {
  const { error } = await supabase
    .from('memoria_neural')
    .insert([{
      content,
      category,
      metadata: { source: 'conversation' }
    }]);

  if (error) console.error("Erro ao gravar:", error);
}
