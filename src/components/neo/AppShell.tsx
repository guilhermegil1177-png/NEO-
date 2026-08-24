// NEO AI — App Shell: Sidebar desktop + Bottom nav mobile
import { NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { type ReactNode, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  LayoutDashboard, MessageSquare, Network, Brain,
  LogOut, ChevronLeft, ChevronRight, Cpu
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/",         label: "COMMAND",  icon: LayoutDashboard, short: "CMD"  },
  { to: "/jarvis",   label: "JARVIS",   icon: MessageSquare,   short: "JAR"  },
  { to: "/enxame",   label: "ENXAME",   icon: Network,         short: "ENX"  },
  { to: "/cognicao", label: "COGNIÇÃO", icon: Brain,           short: "COG"  },
];

interface AppShellProps { children: ReactNode; }

export function AppShell({ children }: AppShellProps) {
  const { signOut, user } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background" data-farda="neo">
      {/* ── Desktop Sidebar ── */}
      <motion.aside
        animate={{ width: collapsed ? 56 : 200 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="hidden md:flex flex-col shrink-0 border-r border-primary/15 bg-[hsl(0_0%_3%)] overflow-hidden"
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-3 py-4 border-b border-primary/10">
          <div className="h-7 w-7 shrink-0 rounded border border-primary/60 flex items-center justify-center neo-mono text-[11px] font-bold text-primary glow-text">N</div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="neo-mono text-[11px] uppercase tracking-[0.25em] text-primary/90 whitespace-nowrap overflow-hidden"
              >
                NEO_OS
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Nav items */}
        <nav className="flex-1 py-3 space-y-1 px-2">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);
            return (
              <NavLink
                key={to}
                to={to}
                className={cn(
                  "flex items-center gap-3 px-2 py-2 rounded transition-all group",
                  active
                    ? "bg-primary/10 border border-primary/30 shadow-[0_0_12px_hsl(var(--primary)/0.15)]"
                    : "border border-transparent hover:bg-primary/5 hover:border-primary/15"
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground group-hover:text-primary/70")} />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      exit={{ opacity: 0, width: 0 }}
                      className={cn(
                        "neo-mono text-[10px] uppercase tracking-widest whitespace-nowrap overflow-hidden",
                        active ? "text-primary" : "text-muted-foreground group-hover:text-primary/70"
                      )}
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary shrink-0 glow-text" />}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-primary/10 px-2 py-3 space-y-1">
          {!collapsed && (
            <div className="px-2 py-1.5 mb-1">
              <p className="neo-mono text-[9px] uppercase tracking-widest text-muted-foreground truncate">
                {user?.email?.split("@")[0] ?? "MESTRE"}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="status-dot status-on" />
                <span className="neo-mono text-[8px] text-primary/60">SOVEREIGN</span>
              </div>
            </div>
          )}
          <button
            onClick={signOut}
            className="w-full flex items-center gap-3 px-2 py-2 rounded border border-transparent hover:bg-destructive/10 hover:border-destructive/30 text-muted-foreground hover:text-destructive transition group"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="neo-mono text-[10px] uppercase tracking-widest">SAIR</span>}
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center gap-2 px-2 py-1.5 rounded border border-primary/10 hover:border-primary/30 text-muted-foreground hover:text-primary transition"
          >
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
          </button>
        </div>
      </motion.aside>

      {/* ── Main content ── */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden min-w-0">
        {children}
      </main>

      {/* ── Mobile Bottom Nav ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-primary/20 bg-[hsl(0_0%_3%/0.95)] backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-around px-1 py-1.5">
          {NAV.map(({ to, label, icon: Icon, short }) => {
            const active = to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);
            return (
              <NavLink
                key={to}
                to={to}
                className={cn(
                  "flex flex-col items-center gap-0.5 px-3 py-2 rounded transition-all min-w-[56px]",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className={cn("h-5 w-5", active && "glow-text")} />
                <span className={cn("neo-mono text-[8px] uppercase tracking-widest", active && "text-primary")}>
                  {short}
                </span>
                {active && <span className="h-0.5 w-4 rounded-full bg-primary" />}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
