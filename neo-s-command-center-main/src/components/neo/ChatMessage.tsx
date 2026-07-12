import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import { Sparkles, User } from "lucide-react";

export type Role = "user" | "assistant";

export interface NeoMessage {
  id: string;
  role: Role;
  content: string;
}

export const ChatMessage = ({ message }: { message: NeoMessage }) => {
  const isUser = message.role === "user";
  return (
    <div
      className={cn(
        "flex gap-3 animate-fade-up",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="h-8 w-8 shrink-0 rounded-full bg-primary/15 border border-primary/40 flex items-center justify-center">
          <Sparkles className="h-4 w-4 text-primary" />
        </div>
      )}
      <div
        className={cn(
          "max-w-[78%] rounded-2xl px-4 py-3 text-sm",
          isUser
            ? "bg-primary text-primary-foreground rounded-br-sm shadow-[0_0_24px_hsl(var(--glow)/0.25)]"
            : "surface-elevated rounded-bl-sm"
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        ) : (
          <div className="neo-prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {message.content}
            </ReactMarkdown>
          </div>
        )}
      </div>
      {isUser && (
        <div className="h-8 w-8 shrink-0 rounded-full bg-muted border border-border flex items-center justify-center">
          <User className="h-4 w-4 text-muted-foreground" />
        </div>
      )}
    </div>
  );
};
