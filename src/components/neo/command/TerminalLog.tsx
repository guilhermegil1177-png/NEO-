import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export type LogRole = "user" | "neo" | "system";
export interface LogEntry {
  id: string;
  role: LogRole;
  content: string;
  ts: number;
}

const fmt = (ts: number) =>
  new Date(ts).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const TerminalLog = ({ entries, thinking }: { entries: LogEntry[]; thinking: boolean }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" });
  }, [entries, thinking]);

  return (
    <div
      ref={ref}
      className="term-log h-full overflow-y-auto neo-scroll px-2 py-2 space-y-1.5"
    >
      {entries.map((e) => (
        <div key={e.id} className="animate-fade-up">
          <span className="text-muted-foreground/60">[{fmt(e.ts)}]</span>{" "}
          {e.role === "user" && (
            <>
              <span className="term-prompt">mestre@neo:~$</span>{" "}
              <span className="term-user">{e.content}</span>
            </>
          )}
          {e.role === "neo" && (
            <div className="pl-2 border-l border-primary/30 ml-1 mt-1 mb-1">
              <span className="neo-mono text-[10px] uppercase tracking-widest text-primary/80">
                ◤ NEO ◢
              </span>
              <div className="neo-prose mt-1">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{e.content}</ReactMarkdown>
              </div>
            </div>
          )}
          {e.role === "system" && (
            <span className="neo-mono text-[10px] uppercase tracking-widest text-warning text-yellow-400/80">
              » {e.content}
            </span>
          )}
        </div>
      ))}
      {thinking && (
        <div className="flex items-center gap-1 pl-2">
          <span className="neo-mono text-[10px] uppercase tracking-widest text-primary/80">
            ◤ NEO ◢
          </span>
          <span className="flex gap-1 ml-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-thinking" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-thinking" style={{ animationDelay: "0.15s" }} />
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-thinking" style={{ animationDelay: "0.3s" }} />
          </span>
        </div>
      )}
    </div>
  );
};
