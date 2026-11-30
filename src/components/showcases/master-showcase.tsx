"use client";

import {
  ProjectStackingDeckSection,
  StickyEngineeringStack,
} from "@/components/showcases/architect-showcase";
import { InversionCirclePortalSection } from "@/components/showcases/lab-showcase";
import {
  ScrollTimelineSection,
  VelocityScrollBanner,
} from "@/components/showcases/shared/motion-primitives";
import { HeroCommandFold } from "@/components/showcases/shared/scroll-heroes";
import { SmoothScrollShell } from "@/components/showcases/shared/smooth-scroll-shell";

const BEATS = [
  { id: "hero-stage", labelAr: "مركز القيادة", labelEn: "COMMAND HERO" },
  { id: "master-pillars", labelAr: "الركائز الخمس", labelEn: "5 PILLARS" },
  { id: "master-deck", labelAr: "نماذج الأعمال", labelEn: "3D DECK" },
  { id: "master-timeline", labelAr: "رحلة البناء", labelEn: "LIFECYCLE" },
  { id: "master-portal", labelAr: "ابدأ مشروعك", labelEn: "START PROJECT" },
];

export function MasterDreamShowcase() {
  return (
    <SmoothScrollShell conceptId="master" beats={BEATS}>
      {/* Act 1: Architect #1 Redesigned — High-Contrast Display Typography & 3D Command Console */}
      <HeroCommandFold conceptParam="master" />

      {/* Velocity Architectural Ticker */}
      <VelocityScrollBanner />

      {/* Act 2: Architect #2 — High-Contrast Sticky 5-Layer Engineering Stack */}
      <StickyEngineeringStack id="master-pillars" />

      {/* Act 3: Architect #3 — 3D Scroll Stacking Project Deck */}
      <ProjectStackingDeckSection id="master-deck" />

      {/* Act 4: Cinema #4 — 6-Stage Project Lifecycle Timeline (Discovery Call -> Post-Launch Care) */}
      <ScrollTimelineSection id="master-timeline" />

      {/* Act 5: Interactive Lab #4 — Expanding Color-Inversion Scroll Portal into SiteFooter */}
      <InversionCirclePortalSection id="master-portal" />
    </SmoothScrollShell>
  );
}
