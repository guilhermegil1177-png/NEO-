import { Sparkles } from "lucide-react";

export const ThinkingIndicator = () => (
  <div className="flex gap-3 animate-fade-up">
    <div className="h-8 w-8 shrink-0 rounded-full bg-primary/15 border border-primary/40 flex items-center justify-center animate-pulse-glow">
      <Sparkles className="h-4 w-4 text-primary" />
    </div>
    <div className="surface-elevated rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-3">
      <div className="flex gap-1.5">
        <span className="h-2 w-2 rounded-full bg-primary animate-thinking" style={{ animationDelay: "0s" }} />
        <span className="h-2 w-2 rounded-full bg-primary animate-thinking" style={{ animationDelay: "0.2s" }} />
        <span className="h-2 w-2 rounded-full bg-primary animate-thinking" style={{ animationDelay: "0.4s" }} />
      </div>
      <span className="text-xs text-muted-foreground tracking-wide">
        Neo está a pensar…
      </span>
    </div>
  </div>
);
