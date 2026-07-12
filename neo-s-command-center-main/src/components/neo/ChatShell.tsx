import { useEffect, useRef, useState } from "react";
import { ChatMessage, type NeoMessage } from "@/components/neo/ChatMessage";
import { ThinkingIndicator } from "@/components/neo/ThinkingIndicator";
import { Button } from "@/components/ui/button";
import { Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface ChatApiResponse {
  reply: string;
  nicheInfo?: { nome: string; tema: string };
}

interface Props {
  fardaSlug: string;
  fardaNome: string;
  greeting: string;
  linkId?: string;
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
  children?: React.ReactNode;
  heroTitle?: string;
  heroSubtitle?: string;
  onError?: () => void;
  isMirror?: boolean; 
  uiTheme?: any;
  configEspecifica?: any;
}

export const ChatShell: React.FC<Props> = ({
  fardaSlug,
  fardaNome,
  greeting,
  linkId,
  headerLeft,
  headerRight,
  children,
  heroTitle = "Casa do Neo",
  heroSubtitle = "Hub central · Interface Neural de Gestão.",
  onError,
  isMirror = false,
  uiTheme = {},
  configEspecifica,
}) => {
  const [messages, setMessages] = useState<NeoMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [bootContext, setBootContext] = useState<string>("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    document.title = isMirror ? `Neo · ${fardaNome}` : `Neo Core · Mestre`;

    (async () => {
      if (isMirror) {
        setMessages([{ id: crypto.randomUUID(), role: "assistant", content: greeting }]);
        return;
      }

      // 🧠 Ajustado para a nova tabela de mimetismo se necessário, 
      // mas mantemos funcional para o boot atual
      const { data, error } = await supabase
        .from("memoria_neural")
        .select("content, created_at")
        .order("created_at", { ascending: false })
        .limit(10);

      if (cancelled) return;

      let bootMsg: NeoMessage;
      if (!error && data && data.length > 0) {
        const memoryDump = data.reverse().map((m) => `• ${m.content}`).join("\n");
        setBootContext(`[RECALL NEURAL]\n${memoryDump}`);
        bootMsg = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `${greeting}\n\n_Sincronização Cognitiva Activa._`,
        };
      } else {
        bootMsg = { id: crypto.randomUUID(), role: "assistant", content: greeting };
      }
      setMessages([bootMsg]);
    })();

    return () => { cancelled = true; };
  }, [fardaSlug, fardaNome, greeting, isMirror]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: NeoMessage = { id: crypto.randomUUID(), role: "user", content: text };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);

    try {
      // 🚀 Agora envia para o teu engine purificado
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          link_id: linkId,
          boot_context: bootContext || undefined
        }),
      });
      const data: ChatApiResponse = await res.json();
      setMessages((m) => [...m, { id: crypto.randomUUID(), role: "assistant", content: data.reply }]);
    } catch (err) {
      onError?.();
      toast.error("Erro na matriz.");
    } finally {
      setLoading(false);
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const dynamicStyles = {
    backgroundColor: uiTheme?.colors?.bg || 'var(--background)',
    color: uiTheme?.colors?.text || 'var(--foreground)',
    fontSize: uiTheme?.layout?.font_size || 'inherit',
    '--background': uiTheme?.colors?.bg || '0 0% 2%',
    '--foreground': uiTheme?.colors?.text || '187 100% 92%',
    '--primary': uiTheme?.colors?.primary || '187 100% 50%',
    '--border': uiTheme?.colors?.border || '187 90% 50% / 0.18',
  } as React.CSSProperties;

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden" style={dynamicStyles}>
      <main className="flex-1 flex flex-col min-w-0 relative bg-transparent">
        <header className="sticky top-0 z-20 px-4 py-3 border-b border-border/60 backdrop-blur-md bg-transparent">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {!isMirror && headerLeft}
              <div>
                <h2 className="text-base font-semibold">{fardaNome}</h2>
                <p className="text-[11px] text-muted-foreground">
                  {isMirror ? "Assistente Pessoal" : "Cérebro Central"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!isMirror && headerRight}
              <span 
                className="h-2 w-2 rounded-full animate-pulse-glow" 
                style={{ backgroundColor: uiTheme?.colors?.primary || 'hsl(var(--primary))' }}
              />
            </div>
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto max-w-3xl space-y-4">
            {messages.length === 1 && (
              <div 
                className="rounded-2xl border p-6 mb-2"
                style={{ 
                   backgroundColor: uiTheme?.colors?.bubble_bot || 'rgba(0,0,0,0.05)',
                   borderColor: uiTheme?.colors?.border || 'rgba(var(--primary), 0.3)'
                }}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="h-8 w-8 rounded-full border flex items-center justify-center shrink-0" 
                       style={{ borderColor: uiTheme?.colors?.primary, color: uiTheme?.colors?.primary }}>
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <h3 className="text-xl font-semibold">{heroTitle}</h3>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{heroSubtitle}</p>
              </div>
            )}
            {messages.map((m) => <ChatMessage key={m.id} message={m} />)}
            {loading && <ThinkingIndicator />}
          </div>
        </div>

        <div className="p-4 border-t border-border/60 bg-transparent backdrop-blur-sm">
          <div className="mx-auto max-w-3xl">
            <div 
               className="flex items-end gap-2 p-2 rounded-2xl"
               style={{ backgroundColor: uiTheme?.colors?.bubble_user || 'rgba(0,0,0,0.05)' }}
            >
              {/* ✅ TEXTAREA PADRÃO SUBSTITUÍDO PARA EVITAR ERRO DE BUILD */}
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKey}
                placeholder="Escreve aqui..."
                rows={1}
                className="flex-1 resize-none border-0 bg-transparent focus:ring-0 focus:outline-none p-2 text-sm"
              />
              <Button 
                onClick={send} 
                disabled={!input.trim() || loading} 
                size="icon"
                className="hover:opacity-80 transition-opacity"
                style={{ 
                  backgroundColor: uiTheme?.colors?.primary || 'hsl(var(--primary))',
                  color: uiTheme?.colors?.bg || '#fff' 
                }}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
