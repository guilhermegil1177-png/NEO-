import { Cpu, type LucideIcon } from "lucide-react";

/**
 * Neo is a single identity — no persona switching.
 * This file exists purely to centralise the identity config.
 */
export interface Farda {
  id: "neo";
  slug: string;
  nome: string;
  tagline: string;
  tema: string;
  icon: LucideIcon;
}

export const NEO: Farda = {
  id: "neo",
  slug: "neo",
  nome: "Neo Core",
  tagline: "Interface Neural de Gestão",
  tema: "Neon Dark",
  icon: Cpu,
};
