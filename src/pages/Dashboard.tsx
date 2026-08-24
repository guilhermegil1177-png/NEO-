import { Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { SystemStatusPanel } from '@/components/neo/dashboard/SystemStatusPanel';
import { FinancialPanel } from '@/components/neo/dashboard/FinancialPanel';
import { AgentsPanel } from '@/components/neo/dashboard/AgentsPanel';
import { WorkLogPanel } from '@/components/neo/dashboard/WorkLogPanel';
import { HudChatbox } from '@/components/neo/dashboard/HudChatbox';
import { MobileSwipe } from '@/components/neo/dashboard/MobileSwipe';
import { ThoughtCloud } from '@/components/neo/command/ThoughtCloud';

const Dashboard = () => {
  const { user, loading } = useAuth();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    document.documentElement.setAttribute('data-farda', 'neo');
  }, []);

  // Live clock — ticks every second
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="neo-mono text-xs uppercase tracking-[0.4em] text-primary glow-text animate-pulse">
          BOOTING NEOCORE...
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;

  const timeStr = now.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();

  return (
    <div className="min-h-[100dvh] w-full px-3 md:px-6 py-4 scanlines pb-24">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="hud-card relative mb-5 px-4 py-2.5 flex items-center justify-between"
      >
        <span className="hud-corner hud-corner-tl" />
        <span className="hud-corner hud-corner-tr" />
        <span className="hud-corner hud-corner-bl" />
        <span className="hud-corner hud-corner-br" />
        <h1 className="hud-card-title text-[12px]">COMMAND CENTER</h1>
        <div className="flex items-center gap-3 neo-mono text-[10px] uppercase tracking-widest text-primary/80">
          <span>{timeStr}</span>
          <span className="text-muted-foreground">{dateStr}</span>
          <span className="status-dot status-on" />
          <span className="glow-text">SYS_ADMIN</span>
        </div>
      </motion.header>

      {/* Desktop grid */}
      <div className="hidden md:grid grid-cols-12 gap-5">
        <div className="col-span-3 flex flex-col gap-4">
          <SystemStatusPanel />
          <FinancialPanel />
        </div>
        <div className="col-span-6 flex items-center justify-center min-h-[560px]">
          <div className="w-full h-[560px] hud-card relative flex items-center justify-center">
            <span className="hud-corner hud-corner-tl" />
            <span className="hud-corner hud-corner-tr" />
            <span className="hud-corner hud-corner-bl" />
            <span className="hud-corner hud-corner-br" />
            <ThoughtCloud state="idle" label="NEOCORE" context="AWAITING COMMAND..." />
          </div>
        </div>
        <div className="col-span-3 flex flex-col gap-4">
          <AgentsPanel />
          <WorkLogPanel />
        </div>
      </div>

      {/* Mobile swipe panels */}
      <MobileSwipe />

      {/* Floating chatbox — desktop only, replies shown via toast */}
      <div className="hidden md:block">
        <HudChatbox floating />
      </div>
    </div>
  );
};

export default Dashboard;
