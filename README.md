# NEO AI — SONeural Command Center v2

> O teu Jarvis real. Vive na cloud, age no teu PC, fala contigo em qualquer dispositivo.

---

## Stack

- **Frontend:** Vite + React 18 + TypeScript + Tailwind CSS
- **UI:** Shadcn/ui + Framer Motion + Three.js (NeoOrb 3D)
- **Backend:** Vercel Serverless Functions (`/api`)
- **Base de dados:** Supabase (PostgreSQL + Realtime)
- **LLM:** Groq (llama-3.3-70b-versatile)
- **Voz STT:** Groq Whisper (`whisper-large-v3`)
- **Voz TTS:** ElevenLabs (`eleven_multilingual_v2`) com fallback para browser TTS

---

## Páginas

| Rota | Descrição |
|------|-----------|
| `/` | Command Center — NeoOrb + Terminal + Memória Neural |
| `/jarvis` | Chat mobile-first + OpenJarvis Edge Queue |
| `/enxame` | Swarm Matrix — agentes Ruflo/Agency + telemetria |
| `/cognicao` | CRUD inline de perfil cognitivo + heurísticas |
| `/m/:bot_id` | Mirror — chat público por agente/persona |

---

## Deploy na Vercel (5 minutos)

### 1. Supabase — Executar as migrações

No Supabase Dashboard → SQL Editor, executa os ficheiros por ordem:

```
supabase/migrations/20260426000127_*.sql
supabase/migrations/20260428144726_*.sql
supabase/migrations/20260429004034_*.sql
supabase/migrations/20260506123139_*.sql
supabase/migrations/20260608000001_neo_v2_tables.sql  ← NOVO
```

### 2. Vercel — Importar repositório

1. Push do código para GitHub
2. Importa no Vercel: https://vercel.com/new
3. Framework: **Vite**

### 3. Vercel — Variáveis de ambiente

Em **Settings → Environment Variables**, adiciona todas as variáveis do `.env.example`.

Mínimo obrigatório para funcionar:
```
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
GROQ_API_KEY
```

Para voz completa (Jarvis real):
```
ELEVENLABS_API_KEY
ELEVENLABS_VOICE_ID
```

### 4. Deploy

```bash
vercel --prod
```

---

## Desenvolvimento Local

```bash
# Instalar dependências
npm install

# Copiar variáveis de ambiente
cp .env.example .env
# Preenche o .env com os teus valores

# Iniciar servidor de desenvolvimento
npm run dev
```

---

## Usar Voz

### No Command Center (`/`)
- **Segurar o botão do microfone** no NeoOrb → fala → **soltar** → Neo processa e responde em voz alta

### No Jarvis (`/jarvis`)
- Mesmo comportamento — botão de microfone na barra de input

### Como funciona
1. `MediaRecorder` grava áudio em `audio/webm`
2. Enviado para `/api/voice` → Groq Whisper transcreve
3. Texto enviado para `/api/chat` → Groq llama-3.3-70b responde
4. Resposta enviada para `/api/tts` → ElevenLabs gera áudio
5. Áudio reproduzido no browser

---

## OpenJarvis Edge — Daemon Local

A tabela `openjarvis_queue` no Supabase funciona como fila de comandos para o teu PC.

Quando envias um comando com prefixos como *"abre"*, *"fecha"*, *"no meu PC"*, ele vai automaticamente para a fila.

Para executar esses comandos localmente, instala o OpenJarvis:

```bash
git clone https://github.com/open-jarvis/OpenJarvis.git
cd OpenJarvis
./scripts/quickstart.sh
```

O daemon lê a `openjarvis_queue` via Supabase Realtime e executa as tarefas no teu sistema de ficheiros.

---

## Ruflo — Motor de Swarms

O Neo já suporta comandos Ruflo inline. Quando o General detecta uma tarefa técnica, emite:

```
[ruflo: swarm_init {"topology":"hierarchical","maxAgents":4}]
[ruflo: memory_search {"query":"padrão de autenticação"}]
```

Para activar o Ruflo MCP server localmente:

```bash
npx ruflo@latest init
npx ruflo@latest daemon start
```

E define `RUFLO_MCP_URL=http://localhost:3001` no `.env`.

---

## Agency-Agents — Personas

Os agentes especializados vivem na tabela `neo_bots`. Para adicionar personas do Agency-Agents:

```bash
git clone https://github.com/msitarzewski/agency-agents.git
```

Copia o conteúdo dos ficheiros `.md` como `config_especifica` em novos registos de `neo_bots`.

---

*NEO AI v2 — Sistema Soberano de Orquestração Agêntica*
