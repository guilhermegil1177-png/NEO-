// src/lib/neo/github.ts
export async function pushToGithub(fileName: string, content: string, commitMessage: string) {
  const token = import.meta.env.VITE_GITHUB_TOKEN;
  const owner = "guilhermegil1177-png";
  const repo = "neo-s-command-center";

  if (!token) return "Mano, falta o VITE_GITHUB_TOKEN.";

  try {
    const fileUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${fileName}`;
    const getRes = await fetch(fileUrl, {
      headers: { "Authorization": `token ${token}` }
    });
    
    let sha;
    if (getRes.ok) {
      const fileData = await getRes.json();
      sha = fileData.sha;
    }

    const response = await fetch(fileUrl, {
      method: "PUT",
      headers: {
        "Authorization": `token ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: commitMessage,
        content: btoa(unescape(encodeURIComponent(content))), // Suporte para acentos e emojis
        sha: sha
      }),
    });

    if (response.ok) return `Código injetado com sucesso no GitHub, Mano! Vercel em deploy.`;
    return "Mano, falha ao injetar no GitHub.";
  } catch (error) {
    return "Erro crítico no sistema de ficheiros, Mestre.";
  }
}

export async function getFromGithub(fileName: string) {
  const token = import.meta.env.VITE_GITHUB_TOKEN;
  const owner = "guilhermegil1177-png";
  const repo = "neo-s-command-center";

  try {
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${fileName}`;
    const res = await fetch(url, {
      headers: { "Authorization": `token ${token}` }
    });

    if (!res.ok) return null;
    const data = await res.json();
    // Decodifica lidando com UTF-8
    return decodeURIComponent(escape(atob(data.content)));
  } catch (error) {
    return null;
  }
}
