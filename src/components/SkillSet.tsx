import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import {
  Database, Code2, ShieldCheck, FileText, GitBranch,
  AlertTriangle, Package, BarChart2, Repeat,
  Factory, Layers, CalendarClock, MonitorSmartphone, Server,
  ArrowLeftRight, Settings, DollarSign, BarChart, Cog,
  Brain, Map, Globe, Languages, Truck, Cpu,
  Zap, Eye, TrendingUp, Users, Lightbulb, Wrench,
  Target, LineChart, UserCheck, Rocket, PlaneTakeoff,
  BrainCircuit, Network, Shuffle
} from 'lucide-react';

/* ─────────────────────────── Data ───────────────────────────── */

type Accent = {
  text: string; border: string; iconBg: string; gradient: string;
};

const accents: Record<string, Accent> = {
  sky: {
    text: 'text-sky-400',
    border: 'hover:border-sky-400/30',
    iconBg: 'border-sky-400/20 bg-sky-400/5',
    gradient: 'from-sky-400 to-blue-400',
  },
  emerald: {
    text: 'text-emerald-400',
    border: 'hover:border-emerald-400/30',
    iconBg: 'border-emerald-400/20 bg-emerald-400/5',
    gradient: 'from-emerald-400 to-teal-400',
  },
  amber: {
    text: 'text-amber-400',
    border: 'hover:border-amber-400/30',
    iconBg: 'border-amber-400/20 bg-amber-400/5',
    gradient: 'from-amber-400 to-orange-400',
  },
};

const sections = [
  {
    id: 'systems',
    label: '01',
    accent: 'sky',
    title: 'Systems Design & ERP Architecture',
    subtitle: 'Designing enterprise manufacturing systems end to end — architecture, data models, costing, and migration strategy across Business Central, Dynamics AX, and MIL-SPEC production environments.',
    skills: [
      { icon: Factory, title: 'Manufacturing ERP Architecture', desc: 'Designing end-to-end ERP systems, including architecture development, data transition, and data validation for Business Central v27+.' },
      { icon: ArrowLeftRight, title: 'ERP Migration Strategy', desc: 'Leading migration from legacy ERP to BC: 750,000-item activity analysis, classification frameworks, cross-reference consolidation, go-live planning.' },
      { icon: Layers, title: 'Multi-Level BOM Design', desc: 'BOMs up to 7 levels deep with phantom assemblies, routing link codes, scrap factors, variant-level component selection, and subcontracting.' },
      { icon: BarChart, title: 'Data Architecture & Analytics', desc: 'Custom table design for BOM simulation and exception tracking, plus analytics on vendor quality, scrap trends, and planning parameters.' },
      { icon: Settings, title: 'MRP & Supply Chain Config', desc: 'Reordering policies, safety stock, reorder points, lead time management — demand-driven replenishment for items with 2-day to 4-month lead times.' },
      { icon: DollarSign, title: 'Standard Cost System Design', desc: 'Multi-level standard costing: material, direct labor from routing, setup amortization, overhead, subcontracting cost, scrap allowances, variance analysis.' },
      { icon: MonitorSmartphone, title: 'Microsoft Dynamics 365 BC', desc: 'Deep functional expertise in BC v27+: production orders, planning worksheets, subcontracting, standard costing, and item variants.' },
      { icon: Server, title: 'Dynamics AX & ERPNext', desc: 'Scale production planning in AX, plus hands-on deployment and testing of open-source ERPNext in local environments.' },
      { icon: Cog, title: 'MIL-SPEC Connector Manufacturing', desc: 'Shell machining, outsourced plating with QC, contact hooding, insert assembly, epoxy potting, and electrical testing per MIL-DTL-38999.' },
      { icon: Map, title: 'AutoCAD & Technical Drawing', desc: 'Proficiency with technical drawings and reading/creating schematics for manufacturing production planning and component design.' },
    ],
  },
  {
    id: 'tools',
    label: '02',
    accent: 'emerald',
    title: 'Tool Building — Python, Data & AI',
    subtitle: 'Writing the software that runs the systems: ETL pipelines, automation agents, vision scrapers, and self-hosted AI — built for recurring production use, not one-off scripts.',
    skills: [
      { icon: Code2, title: 'Python Programming', desc: 'csv, pandas, re, os — multi-phase scripts with control flow, string manipulation, and file I/O built for repeatable production runs.' },
      { icon: Database, title: 'Data Engineering & ETL', desc: 'Full Extract → Transform → Load pipelines — reading raw messy CSVs, cleaning them, and delivering structured, consumption-ready files.' },
      { icon: Zap, title: 'Desktop Automation Agents', desc: 'PyAutoGUI, OCR, and AI-generated text combined into agents that drive legacy software no API has ever touched.' },
      { icon: Cpu, title: 'Local AI Infrastructure', desc: 'Pulled, ran, and fine-tuned models like LLaMA 3.1 locally — deploying AI on private infrastructure, not just consuming APIs.' },
      { icon: BrainCircuit, title: 'AI + ERP Integration', desc: 'Designing AI that understands user requests, modifies ERP data, analyzes production data, and provides intelligent feedback.' },
      { icon: Repeat, title: 'Reusable Process Automation', desc: 'Configuration-driven tools (INPUT_FILE, OUTPUT_FILE) built for recurring file processing — tools, not one-time cleanups.' },
      { icon: ShieldCheck, title: 'Data Quality & Validation', desc: 'Count distributions, inspect anomalies, verify after fixing. A disciplined QA mindset that analyses first and fixes second.' },
      { icon: FileText, title: 'Flat File & Encoding Expertise', desc: 'latin-1 vs utf-8-sig, field delimiters, quoted fields with embedded commas, malformed rows — the unglamorous stuff done right.' },
      { icon: AlertTriangle, title: 'Edge Case Engineering', desc: 'Footer lines, manufacturer names with commas, extra price-break columns — handling multiple failure modes inside a single pipeline.' },
      { icon: GitBranch, title: 'Business Logic → Code', desc: 'Extracting MfgCode from ItemBarCode by pattern-matching against ManufacturerPartNumber — translating domain rules into software.' },
      { icon: BarChart2, title: 'Reporting Integration', desc: 'UTF-8 BOM encoding, column ordering, clean output — preparing data specifically for end-user consumption in Excel and Power BI.' },
      { icon: Package, title: 'Supply Chain Data Mastery', desc: 'Manufacturer part numbers, barcodes, price breaks, quantity tiers — inventory and catalog data for parts distribution.' },
    ],
  },
  {
    id: 'leadership',
    label: '03',
    accent: 'amber',
    title: 'Operations Leadership & Systems Thinking',
    subtitle: 'Bridging engineering, operations, and AI — with international experience, bilingual communication, and an ownership mindset.',
    skills: [
      { icon: Brain, title: 'Systems Thinker', desc: 'Management Engineering education trains the eye to see processes, constraints, optimization logic, and resource flows across the value chain.' },
      { icon: CalendarClock, title: 'Production Planning Specialist', desc: 'Managing 2,400+ order lines/month, inventory levels, material reservations, order forecasting, and work center demand balancing.' },
      { icon: Target, title: 'Constraint-First Optimization', desc: 'Constantly asking: where is delay created? What can be automated? What is the bottleneck? Theory of Constraints in daily practice.' },
      { icon: Users, title: 'Automotive Tier 1 Experience', desc: 'Tier 1 supplier environment for Audi, VW, Mercedes-Benz, BMW — just-in-time pressure and zero tolerance for delays.' },
      { icon: Globe, title: 'Global Manufacturing Operations', desc: 'Worked across Turkey, Bulgaria, Mexico, and the United States — international adaptability and cross-cultural competence.' },
      { icon: Languages, title: 'Bilingual Operational Communicator', desc: 'Professional Spanish in production and logistics environments — rare and valuable in North American manufacturing.' },
      { icon: Truck, title: 'Logistics + Production Bridge', desc: 'Logistics controller background: customer demand visibility, delivery schedules, inventory positioning, transportation impact.' },
      { icon: TrendingUp, title: 'Data-Driven Planner', desc: 'Relying on demand patterns, historical data, lead times, and capacity assumptions — structured logic, not intuition.' },
      { icon: Eye, title: 'Process Signal Architect', desc: 'Designing AI-triggered signals inside workflows — automation triggers, intelligent alerts, and proactive systems built for response.' },
      { icon: LineChart, title: 'Production Risk Analyst', desc: 'Sensitive to under-planning, overproduction, supply chain delay, and inventory cost — balancing risk across the planning horizon.' },
      { icon: UserCheck, title: 'Governance & Accountability', desc: 'Who changed what? Where are session logs? How is accountability tracked? Governance maturity built into daily ERP operations.' },
      { icon: Wrench, title: 'ERP Customization Strategist', desc: 'Never accepting out-of-the-box limits — designing systems that improve decision-making rather than conforming to defaults.' },
      { icon: Lightbulb, title: 'AI-Augmented Operations Visionary', desc: 'AI to predict shortages, calculate smarter ATP, and reduce manual review — Human + AI collaboration in planning.' },
      { icon: Rocket, title: 'Entrepreneurial Ownership', desc: 'Thinking in terms of products, tooling, and invention — an ownership mindset that goes beyond the job description.' },
      { icon: PlaneTakeoff, title: 'International Mobility', desc: 'Worked abroad, open to relocation, travels strategically — the flexibility global manufacturing demands.' },
      { icon: Network, title: 'Technical + Business Hybrid', desc: 'Sitting between Engineering, Operations, IT, and Business — a hybrid position that is extremely powerful in modern manufacturing.' },
      { icon: Shuffle, title: 'Future Manufacturing Stack', desc: 'AI-Augmented Production Planning — designing the convergence of ERP + AI + Automation that defines next-generation manufacturing.' },
    ],
  },
];

/* ─────────────────────────── Sub-components ───────────────────────────── */

const SectionHeader: React.FC<{
  label: string; title: string; subtitle: string; accent: Accent;
}> = ({ label, title, subtitle, accent }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  return (
    <div ref={ref} className="mb-12">
      <motion.span
        initial={{ opacity: 0, x: -30 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.5 }}
        className={`inline-block font-mono text-xs font-bold tracking-[0.25em] ${accent.text}`}
      >
        SECTION {label}
      </motion.span>
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="mt-3 font-display text-3xl font-bold text-white md:text-4xl"
      >
        {title}
      </motion.h2>
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="mt-4 max-w-3xl text-base leading-relaxed text-zinc-400 md:text-lg"
      >
        {subtitle}
      </motion.p>
    </div>
  );
};

const SkillCard: React.FC<{
  icon: React.ElementType; title: string; desc: string; index: number; accent: Accent;
}> = ({ icon: Icon, title, desc, index, accent }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.55, delay: (index % 3) * 0.08, ease: 'easeOut' }}
      className={`panel ${accent.border} p-6 transition-all duration-300`}
    >
      <div className="flex items-start gap-4">
        <div className={`shrink-0 rounded-lg border p-2.5 ${accent.iconBg}`}>
          <Icon size={18} className={accent.text} />
        </div>
        <div>
          <h3 className="mb-1.5 text-sm font-semibold leading-snug text-white">{title}</h3>
          <p className="text-xs leading-relaxed text-zinc-500">{desc}</p>
        </div>
      </div>
    </motion.div>
  );
};

const ScrollProgress: React.FC = () => {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => {
      const el = document.documentElement;
      const total = el.scrollHeight - el.clientHeight;
      setProgress(total > 0 ? (el.scrollTop / total) * 100 : 0);
    };
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return (
    <div className="fixed inset-x-0 top-0 z-[100] h-0.5 bg-white/[0.06]">
      <div
        className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
};

const HeroBanner: React.FC = () => (
  <div className="relative overflow-hidden px-4 py-24 text-center md:py-28">
    <div className="grid-bg pointer-events-none absolute inset-0" />
    <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/[0.05] blur-3xl" />

    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      className="relative mx-auto max-w-4xl"
    >
      <span className="eyebrow">Full Skill Profile</span>
      <h1 className="mt-5 font-display text-4xl font-bold leading-tight text-white md:text-6xl">
        Designed in systems.{' '}
        <span className="bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 bg-clip-text text-transparent">
          Delivered as tools.
        </span>
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-zinc-400 md:text-xl">
        Nearly 40 skills across systems design, tool building, and operational leadership —
        built from real factories, real pipelines, and real production chaos.
      </p>

      <div className="mt-10 flex flex-wrap justify-center gap-4">
        {[
          { label: 'ERP Systems', value: '4+', color: 'text-sky-400' },
          { label: 'Items Migrated', value: '750K', color: 'text-emerald-400' },
          { label: 'Order Lines / Month', value: '2,400+', color: 'text-emerald-400' },
          { label: 'Countries Worked', value: '4', color: 'text-amber-400' },
        ].map((s) => (
          <div key={s.label} className="panel px-5 py-3 text-center">
            <p className={`font-mono text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="mt-0.5 text-xs text-zinc-500">{s.label}</p>
          </div>
        ))}
      </div>
    </motion.div>
  </div>
);

/* ─────────────────────────── Main Page ───────────────────────────────── */

const SkillSet: React.FC = () => (
  <div className="min-h-screen">
    <ScrollProgress />
    <HeroBanner />

    <div className="container mx-auto space-y-28 px-4 pb-24">
      {sections.map((section) => {
        const accent = accents[section.accent];
        return (
          <section key={section.id}>
            <SectionHeader label={section.label} title={section.title} subtitle={section.subtitle} accent={accent} />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {section.skills.map((skill, i) => (
                <SkillCard key={skill.title} icon={skill.icon} title={skill.title} desc={skill.desc} index={i} accent={accent} />
              ))}
            </div>
          </section>
        );
      })}

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="border-t border-white/[0.06] py-12 text-center"
      >
        <p className="mb-4 font-mono text-sm text-zinc-500">READY TO COLLABORATE?</p>
        <h3 className="mb-6 font-display text-2xl font-bold text-white md:text-3xl">
          Let's build something that{' '}
          <span className="text-emerald-400">actually works.</span>
        </h3>
        <a
          href="#/contact"
          className="inline-block rounded-xl bg-emerald-400 px-8 py-3 font-semibold text-ink-950 transition-all duration-300 hover:bg-emerald-300"
        >
          Get in Touch
        </a>
      </motion.div>
    </div>
  </div>
);

export default SkillSet;
