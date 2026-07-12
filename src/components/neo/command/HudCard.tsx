import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { type ReactNode } from "react";

interface HudCardProps {
  title: string;
  subtitle?: string;
  delay?: number;
  className?: string;
  bodyClassName?: string;
  right?: ReactNode;
  children: ReactNode;
}

export const HudCard = ({
  title,
  subtitle,
  delay = 0,
  className,
  bodyClassName,
  right,
  children,
}: HudCardProps) => (
  <motion.section
    initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
    transition={{ duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] }}
    className={cn("hud-card flex flex-col", className)}
  >
    <span className="hud-corner hud-corner-tl" />
    <span className="hud-corner hud-corner-tr" />
    <span className="hud-corner hud-corner-bl" />
    <span className="hud-corner hud-corner-br" />
    <header className="hud-card-header">
      <div className="flex items-center gap-2">
        <span className="status-dot status-on" />
        <h3 className="hud-card-title">{title}</h3>
      </div>
      <div className="flex items-center gap-2">
        {subtitle && (
          <span className="neo-mono text-[9px] uppercase tracking-widest text-muted-foreground">
            {subtitle}
          </span>
        )}
        {right}
      </div>
    </header>
    <div className={cn("hud-card-body flex-1 min-h-0", bodyClassName)}>
      {children}
    </div>
  </motion.section>
);
