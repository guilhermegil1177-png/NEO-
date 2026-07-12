// src/lib/neo/intelligence.ts
export async function askGroq(userInput: string, history: any[], systemPrompt: string) {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;

  if (!apiKey) {
    return "Mano, falta a VITE_GROQ_API_KEY no .env! Sem ela não consigo pensar.";
  }

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemPrompt },
          ...history,
          { role: "user", content: userInput }
        ],
        temperature: 0.8, // Um pouco de criatividade para parecer humano
      }),
    });

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error("Erro na sinapse:", error);
    return "Houve um curto-circuito nos meus servidores, mano. Tenta de novo.";
  }
}
