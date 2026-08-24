import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ThoughtCloud } from "@/components/neo/command/ThoughtCloud";
import { SystemStatusPanel } from "./SystemStatusPanel";
import { FinancialPanel } from "./FinancialPanel";
import { AgentsPanel } from "./AgentsPanel";
import { WorkLogPanel } from "./WorkLogPanel";
import { HudChatbox } from "./HudChatbox";

const SCREENS = ["finance", "core", "agents"] as const;
type Screen = (typeof SCREENS)[number];

export const MobileSwipe = () => {
  const [idx, setIdx] = useState(1); // start on Core

  const goto = (i: number) => {
    if (i < 0 || i >= SCREENS.length) return;
    setIdx(i);
  };

  const screen: Screen = SCREENS[idx];

  return (
    <div className="md:hidden relative h-[calc(100dvh-140px)] overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={screen}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.25}
          onDragEnd={(_, info) => {
            if (info.offset.x < -60) goto(idx + 1);
            else if (info.offset.x > 60) goto(idx - 1);
          }}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: 0.35 }}
          className="h-full px-1 pb-24 overflow-y-auto neo-scroll"
        >
          {screen === "core" && (
            <div className="hud-card relative h-[440px] flex items-center justify-center">
              <span className="hud-corner hud-corner-tl" />
              <span className="hud-corner hud-corner-tr" />
              <span className="hud-corner hud-corner-bl" />
              <span className="hud-corner hud-corner-br" />
              <ThoughtCloud state="idle" label="NEOCORE" context="AWAITING COMMAND..." />
            </div>
          )}
          {screen === "finance" && (
            <div className="flex flex-col gap-4">
              <SystemStatusPanel />
              <FinancialPanel />
            </div>
          )}
          {screen === "agents" && (
            <div className="flex flex-col gap-4">
              <AgentsPanel />
              <WorkLogPanel />
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Dots */}
      <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
        {SCREENS.map((s, i) => (
          <button
            key={s}
            onClick={() => goto(i)}
            className={[
              "h-1.5 rounded-full transition-all",
              i === idx
                ? "w-6 bg-primary shadow-[0_0_8px_hsl(var(--primary))]"
                : "w-1.5 bg-primary/30",
            ].join(" ")}
          />
        ))}
      </div>

      <HudChatbox floating />
    </div>
  );
};