import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import {
    ArrowRight, ArrowUpRight, Download, Bot, Workflow, Database,
    Eye, FileSpreadsheet, GitBranch, Network, Crosshair, Users,
} from 'lucide-react';

const fadeUp = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, delay, ease: 'easeOut' as const },
});

const Reveal: React.FC<{ delay?: number; className?: string; children: React.ReactNode }> = ({ delay = 0, className, children }) => {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, margin: '-60px' });
    return (
        <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 32 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay, ease: 'easeOut' }}
            className={className}
        >
            {children}
        </motion.div>
    );
};

/* ────────────────────────── Animated terminal ────────────────────────── */

type TermLine = { kind: 'cmd' | 'out' | 'ok' | 'warn'; text: string };

const TERMINAL_SCRIPT: { cmd: string; out: TermLine[] }[] = [
    {
        cmd: 'python migrate.py --source legacy_erp --target d365bc',
        out: [
            { kind: 'out', text: 'scanning 750,000 item records…' },
            { kind: 'out', text: '12,408 active SKUs classified · 7-level BOMs resolved' },
            { kind: 'ok', text: 'migration plan written → golive_plan.xlsx' },
        ],
    },
    {
        cmd: 'centaurus watch --inbox sales@plant01',
        out: [
            { kind: 'out', text: 'new inquiry parsed · 14 line items extracted' },
            { kind: 'out', text: 'matching part numbers against BC catalog…' },
            { kind: 'ok', text: 'quote Q-2207 drafted in 9.2s' },
        ],
    },
    {
        cmd: 'python reorder.py --policy lead-time-variability',
        out: [
            { kind: 'out', text: '1,240 open orders · 312 items below reorder point' },
            { kind: 'warn', text: 'item 1024 breaches safety stock in 4 days' },
            { kind: 'ok', text: 'draft PO pushed to Business Central' },
        ],
    },
];

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const Terminal: React.FC = () => {
    const [lines, setLines] = useState<TermLine[]>([]);
    const [typing, setTyping] = useState('');

    useEffect(() => {
        let cancelled = false;
        const run = async () => {
            while (!cancelled) {
                for (const entry of TERMINAL_SCRIPT) {
                    if (cancelled) return;
                    for (let i = 1; i <= entry.cmd.length; i++) {
                        if (cancelled) return;
                        setTyping(entry.cmd.slice(0, i));
                        await sleep(26);
                    }
                    await sleep(350);
                    setTyping('');
                    setLines((prev) => [...prev.slice(-9), { kind: 'cmd', text: entry.cmd }]);
                    for (const out of entry.out) {
                        if (cancelled) return;
                        await sleep(520);
                        setLines((prev) => [...prev.slice(-9), out]);
                    }
                    await sleep(2200);
                }
                setLines([]);
            }
        };
        run();
        return () => { cancelled = true; };
    }, []);

    const lineColor = (kind: TermLine['kind']) =>
        kind === 'cmd' ? 'text-zinc-100'
            : kind === 'ok' ? 'text-emerald-400'
                : kind === 'warn' ? 'text-amber-400'
                    : 'text-zinc-500';

    return (
        <div className="panel overflow-hidden shadow-2xl shadow-black/60">
            <div className="flex items-center gap-2 border-b border-white/[0.07] bg-white/[0.02] px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
                <span className="ml-3 font-mono text-xs text-zinc-500">gokhan@ops — tools in production</span>
            </div>
            <div className="h-[340px] space-y-2 overflow-hidden p-5 font-mono text-[13px] leading-relaxed">
                {lines.map((l, i) => (
                    <div key={i} className={lineColor(l.kind)}>
                        {l.kind === 'cmd' ? <span className="text-emerald-400">$ </span> : <span className="text-zinc-700">{l.kind === 'warn' ? '⚠ ' : l.kind === 'ok' ? '✓ ' : '→ '}</span>}
                        {l.text}
                    </div>
                ))}
                <div className="text-zinc-100">
                    <span className="text-emerald-400">$ </span>
                    {typing}
                    <span className="ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-emerald-400 animate-blink" />
                </div>
            </div>
        </div>
    );
};

/* ────────────────────────── Tech marquee ────────────────────────── */

const STACK = [
    'Python', 'Dynamics 365 BC', 'Dynamics AX', 'SQL Server', 'Power BI', 'pandas',
    'MRP / MPS', 'OpenCV', 'PyAutoGUI', 'LLaMA 3.1', 'ERPNext', 'Recharts',
    'Standard Costing', 'Multi-level BOM', 'AutoCAD', 'React', 'TypeScript', 'ETL Pipelines',
];

const Marquee: React.FC = () => (
    <div className="relative overflow-hidden border-y border-white/[0.06] bg-white/[0.01] py-4">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-ink-950 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-ink-950 to-transparent" />
        <div className="flex w-max animate-marquee gap-10">
            {[...STACK, ...STACK].map((item, i) => (
                <span key={i} className="flex items-center gap-10 whitespace-nowrap font-mono text-sm text-zinc-600">
                    {item}
                    <span className="text-emerald-500/40">·</span>
                </span>
            ))}
        </div>
    </div>
);

/* ────────────────────────── System architecture map ────────────────────────── */

const MapNode: React.FC<{
    x: number; y: number; w?: number; label: string; sub?: string; accent?: 'emerald' | 'sky' | 'amber' | 'zinc';
}> = ({ x, y, w = 150, label, sub, accent = 'zinc' }) => {
    const stroke = { emerald: '#34d39966', sky: '#38bdf866', amber: '#fbbf2466', zinc: '#3f3f46' }[accent];
    const text = { emerald: '#34d399', sky: '#38bdf8', amber: '#fbbf24', zinc: '#a1a1aa' }[accent];
    const h = sub ? 52 : 40;
    return (
        <g>
            <rect x={x} y={y} width={w} height={h} rx={10} fill="#101014" stroke={stroke} strokeWidth={1.2} />
            <text x={x + w / 2} y={y + (sub ? 22 : 25)} textAnchor="middle" fill={text}
                style={{ font: '600 11.5px "JetBrains Mono", monospace' }}>{label}</text>
            {sub && (
                <text x={x + w / 2} y={y + 38} textAnchor="middle" fill="#52525b"
                    style={{ font: '400 9.5px "JetBrains Mono", monospace' }}>{sub}</text>
            )}
        </g>
    );
};

const FlowPath: React.FC<{ d: string; color?: string }> = ({ d, color = '#34d399' }) => (
    <>
        <path d={d} fill="none" stroke="#27272a" strokeWidth={1.5} />
        <path d={d} fill="none" stroke={color} strokeWidth={1.5} strokeDasharray="4 10"
            strokeLinecap="round" className="animate-flow-dash" opacity={0.85} />
    </>
);

const SystemMap: React.FC = () => (
    <div className="panel relative overflow-hidden p-4 sm:p-8">
        <div className="absolute inset-0 grid-bg pointer-events-none opacity-60" />
        <div className="mb-6 flex items-center justify-between relative">
            <p className="font-mono text-xs tracking-[0.2em] text-zinc-500">REFERENCE ARCHITECTURE · SIGNAL → DECISION</p>
            <span className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1 font-mono text-[10px] text-emerald-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> LIVE FLOW
            </span>
        </div>
        <svg viewBox="0 0 900 330" className="relative w-full">
            {/* sources → ETL */}
            <FlowPath d="M 165 60 C 220 60 210 140 255 148" color="#38bdf8" />
            <FlowPath d="M 165 158 H 255" color="#38bdf8" />
            <FlowPath d="M 165 256 C 220 256 210 175 255 166" color="#38bdf8" />
            {/* ETL → AI / planning */}
            <FlowPath d="M 405 145 C 440 130 440 95 470 88" />
            <FlowPath d="M 405 170 C 440 185 440 220 470 228" />
            {/* AI ↔ ERP */}
            <FlowPath d="M 620 88 C 655 88 655 150 685 152" />
            <FlowPath d="M 620 228 C 655 228 655 168 685 164" />
            {/* ERP → decisions */}
            <FlowPath d="M 835 140 C 870 120 850 60 815 52 L 745 52" color="#fbbf24" />
            <FlowPath d="M 835 175 C 870 195 850 262 815 268 L 745 268" color="#fbbf24" />
            {/* feedback loop */}
            <FlowPath d="M 540 268 C 420 320 340 300 330 200" color="#fbbf2455" />

            <MapNode x={15} y={40} label="CUSTOMER EMAILS" sub="inquiries · POs" accent="sky" />
            <MapNode x={15} y={138} label="ERP TRANSACTIONS" sub="orders · ledgers" accent="sky" />
            <MapNode x={15} y={236} label="SHOP-FLOOR DATA" sub="sensors · output" accent="sky" />

            <MapNode x={255} y={131} label="ETL · PYTHON" sub="clean · validate · shape" accent="emerald" />

            <MapNode x={470} y={62} label="CENTAURUS AI" sub="extract · draft · decide" accent="emerald" />
            <MapNode x={470} y={202} label="PLANNING ENGINE" sub="MRP · netting · capacity" accent="emerald" />

            <MapNode x={685} y={131} w={150} label="ERP · D365 BC" sub="single source of truth" accent="zinc" />

            <MapNode x={595} y={30} label="SALES QUOTES" accent="amber" />
            <MapNode x={595} y={246} label="POs + SCHEDULE" accent="amber" />

            <text x={330} y={318} fill="#52525b" style={{ font: '400 10px "JetBrains Mono", monospace' }}>
                ← outcomes feed back into the pipeline
            </text>
        </svg>
    </div>
);

/* ────────────────────────── Tools bento ────────────────────────── */

type Tool = {
    icon: React.ElementType;
    name: string;
    desc: string;
    tags: string[];
    metric: string;
    to?: string;
    href?: string;
    big?: boolean;
    wide?: boolean;
};

const TOOLS: Tool[] = [
    {
        icon: Bot,
        name: 'Centaurus AI',
        desc: 'A self-hosted AI agent I designed, built, and deployed at work. It reads forwarded customer emails, extracts requirements, and drafts structured sales quotes — fine-tuned open-source models running on private infrastructure.',
        tags: ['LLaMA', 'Fine-tuning', 'On-prem'],
        metric: 'In production today',
        to: '/centaurus',
        big: true,
    },
    {
        icon: Workflow,
        name: 'Planning Engine Simulator',
        desc: 'Interactive MRP sandbox — inventory dynamics, multi-level BOM netting, and a digital-twin radar you can drive from the browser.',
        tags: ['React', 'Recharts', 'MRP'],
        metric: 'Try it live',
        to: '/live-demo',
        big: true,
    },
    {
        icon: GitBranch,
        name: 'Automated PO Issuance',
        desc: 'Python service watching inventory in Business Central; computes reorder points from lead-time variability and drafts POs.',
        tags: ['Python', 'BC API', 'SQL'],
        metric: '−24% stockouts · 12 hrs/week saved',
    },
    {
        icon: Eye,
        name: 'Legacy Vision Scraper',
        desc: 'Desktop vision agent (PyAutoGUI + OpenCV + OCR) extracting shipping data from a 15-year-old AS/400 terminal with no API.',
        tags: ['OpenCV', 'OCR', 'Automation'],
        metric: '100% accuracy · zero manual entry',
    },
    {
        icon: Database,
        name: 'ERP Migration Toolkit',
        desc: 'Classification and cross-reference pipeline behind a 750,000-item legacy-to-BC migration: activity analysis, BOM resolution, go-live plan.',
        tags: ['pandas', 'D365 BC', 'ETL'],
        metric: '750K items analyzed',
    },
    {
        icon: FileSpreadsheet,
        name: 'Inventory Aging Model',
        desc: 'SQL model turning raw transaction ledgers into aging buckets that surface slow-moving capital, on an automated monthly cadence.',
        tags: ['SQL Server', 'Finance'],
        metric: '$200K inventory released',
        wide: true,
    },
];

const ToolCard: React.FC<{ tool: Tool; index: number }> = ({ tool, index }) => {
    const Icon = tool.icon;
    const inner = (
        <>
            <div className="flex items-start justify-between">
                <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-2.5">
                    <Icon className="h-5 w-5 text-emerald-400" />
                </div>
                {(tool.to || tool.href) && (
                    <ArrowUpRight className="h-4 w-4 text-zinc-600 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-400" />
                )}
            </div>
            <h3 className="mt-5 font-display text-lg font-semibold text-white">{tool.name}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-500">{tool.desc}</p>
            <div className="mt-5 flex flex-wrap gap-2">
                {tool.tags.map((t) => (
                    <span key={t} className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-zinc-400">{t}</span>
                ))}
            </div>
            <div className="mt-4 border-t border-white/[0.06] pt-3 font-mono text-xs text-emerald-400">{tool.metric}</div>
        </>
    );
    const cls = 'panel panel-hover group flex h-full flex-col p-6';
    const span = tool.wide ? 'md:col-span-6' : tool.big ? 'md:col-span-3' : 'md:col-span-2';
    return (
        <Reveal delay={(index % 3) * 0.08} className={span}>
            {tool.to
                ? <Link to={tool.to} className={cls}>{inner}</Link>
                : <div className={cls}>{inner}</div>}
        </Reveal>
    );
};

/* ────────────────────────── Page ────────────────────────── */

const STATS = [
    { value: '750K', label: 'items analyzed for ERP migration' },
    { value: '2,400+', label: 'order lines planned per month' },
    { value: '7', label: 'BOM levels deep, with phantoms' },
    { value: '4', label: 'countries worked, 4+ ERP systems' },
];

const PRINCIPLES = [
    {
        icon: Crosshair,
        title: 'Constraint first',
        desc: 'Every system starts at the bottleneck. Find where delay is created, design around it, automate what remains — Theory of Constraints applied daily.',
    },
    {
        icon: Network,
        title: 'Signals over reports',
        desc: 'Dashboards describe yesterday. I design pipelines that turn raw events — emails, ledgers, sensor data — into triggers people can act on today.',
    },
    {
        icon: Users,
        title: 'Human + AI, by design',
        desc: 'AI drafts, humans decide. Each tool I ship keeps accountability visible: who changed what, when, and why it was suggested.',
    },
];

const Hero: React.FC = () => {
    return (
        <div className="relative">
            {/* ── Hero ── */}
            <section className="relative overflow-hidden">
                <div className="absolute inset-0 grid-bg pointer-events-none" />
                <div className="pointer-events-none absolute -top-32 left-1/4 h-[500px] w-[500px] rounded-full bg-emerald-500/[0.05] blur-3xl" />
                <div className="pointer-events-none absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full bg-sky-500/[0.04] blur-3xl" />

                <div className="container relative z-10 mx-auto px-4 pb-24 pt-16 lg:pt-24">
                    <div className="grid items-center gap-14 lg:grid-cols-2">
                        <div className="space-y-8">
                            <motion.div {...fadeUp(0)}>
                                <div className="inline-flex items-center gap-2.5 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-4 py-1.5 font-mono text-xs text-emerald-300">
                                    <span className="relative flex h-2 w-2">
                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                                    </span>
                                    Open to roles · Manufacturing · Planning · Ops Tech
                                </div>
                            </motion.div>

                            <motion.h1 {...fadeUp(0.1)} className="font-display text-5xl font-bold leading-[1.05] tracking-tight text-white md:text-6xl">
                                I design the system.
                                <span className="block bg-gradient-to-r from-emerald-400 to-sky-400 bg-clip-text text-transparent">
                                    Then I build the tools
                                </span>
                                that run it.
                            </motion.h1>

                            <motion.p {...fadeUp(0.2)} className="max-w-lg text-lg leading-relaxed text-zinc-400">
                                Production planner turned systems architect. I design ERP architectures,
                                planning engines, and data pipelines for manufacturing — then write the
                                Python, SQL, and AI agents that keep them running without me.
                            </motion.p>

                            <motion.div {...fadeUp(0.3)} className="flex flex-col gap-4 sm:flex-row">
                                <a href="#systems"
                                    className="inline-flex items-center justify-center rounded-xl bg-emerald-400 px-6 py-3.5 text-base font-semibold text-ink-950 shadow-lg shadow-emerald-500/20 transition-all duration-300 hover:bg-emerald-300 hover:shadow-emerald-400/30">
                                    See how I build systems
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </a>
                                <a href="/resume.pdf" download="Gokhan_Sahin_Resume.pdf"
                                    className="inline-flex items-center justify-center rounded-xl border border-white/10 px-6 py-3.5 text-base font-semibold text-zinc-200 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.04]">
                                    <Download className="mr-2 h-4 w-4 text-emerald-400" />
                                    Resume
                                </a>
                            </motion.div>
                        </div>

                        <motion.div
                            initial={{ opacity: 0, x: 40 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.8, delay: 0.25, ease: 'easeOut' }}
                        >
                            <Terminal />
                        </motion.div>
                    </div>
                </div>
            </section>

            <Marquee />

            {/* ── System design ── */}
            <section id="systems" className="container mx-auto scroll-mt-24 px-4 py-24">
                <Reveal className="mb-12 max-w-3xl">
                    <span className="eyebrow">01 · System Design</span>
                    <h2 className="mt-4 font-display text-3xl font-bold text-white md:text-4xl">
                        Every tool lives inside a system I designed first
                    </h2>
                    <p className="mt-4 text-lg leading-relaxed text-zinc-400">
                        From raw signals to decisions on the floor: this is the architecture pattern behind my work —
                        the same shape that powers Centaurus AI, the ERP migration, and the planning automations below.
                    </p>
                </Reveal>

                <Reveal delay={0.1}><SystemMap /></Reveal>

                <div className="mt-6 grid gap-4 md:grid-cols-3">
                    {PRINCIPLES.map((p, i) => (
                        <Reveal key={p.title} delay={i * 0.08}>
                            <div className="panel panel-hover h-full p-6">
                                <p.icon className="h-5 w-5 text-emerald-400" />
                                <h3 className="mt-4 font-display text-base font-semibold text-white">{p.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-zinc-500">{p.desc}</p>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </section>

            {/* ── Tools ── */}
            <section id="tools" className="border-t border-white/[0.06] bg-white/[0.01]">
                <div className="container mx-auto px-4 py-24">
                    <Reveal className="mb-12 flex flex-wrap items-end justify-between gap-6">
                        <div className="max-w-2xl">
                            <span className="eyebrow">02 · Tools I've Built</span>
                            <h2 className="mt-4 font-display text-3xl font-bold text-white md:text-4xl">
                                Software that ships real parts
                            </h2>
                            <p className="mt-4 text-lg leading-relaxed text-zinc-400">
                                Not portfolio pieces — tools running in production environments, each one
                                built to remove a specific bottleneck.
                            </p>
                        </div>
                        <Link to="/portfolio" className="group inline-flex items-center gap-2 font-mono text-sm text-emerald-400 hover:text-emerald-300">
                            full case studies
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Link>
                    </Reveal>

                    <div className="grid gap-4 md:grid-cols-6">
                        {TOOLS.map((tool, i) => <ToolCard key={tool.name} tool={tool} index={i} />)}
                    </div>
                </div>
            </section>

            {/* ── Stats ── */}
            <section className="border-t border-white/[0.06]">
                <div className="container mx-auto grid grid-cols-2 gap-px overflow-hidden px-4 py-16 md:grid-cols-4">
                    {STATS.map((s, i) => (
                        <Reveal key={s.label} delay={i * 0.06}>
                            <div className="p-6 text-center md:text-left">
                                <p className="font-display text-4xl font-bold text-white">{s.value}</p>
                                <p className="mt-2 text-sm leading-snug text-zinc-500">{s.label}</p>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </section>

            {/* ── CTA ── */}
            <section className="border-t border-white/[0.06]">
                <div className="container mx-auto px-4 py-24 text-center">
                    <Reveal>
                        <p className="font-mono text-xs tracking-[0.25em] text-zinc-500">READY WHEN YOU ARE</p>
                        <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl font-bold text-white md:text-5xl">
                            Need someone who can <span className="text-emerald-400">design it</span> and <span className="text-sky-400">build it</span>?
                        </h2>
                        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                            <Link to="/contact"
                                className="inline-flex items-center rounded-xl bg-emerald-400 px-8 py-3.5 font-semibold text-ink-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-300">
                                Get in touch
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                            <Link to="/live-demo"
                                className="inline-flex items-center rounded-xl border border-white/10 px-8 py-3.5 font-semibold text-zinc-200 transition-all hover:border-white/20 hover:bg-white/[0.04]">
                                Try the live planning demo
                            </Link>
                        </div>
                    </Reveal>
                </div>
            </section>
        </div>
    );
};

export default Hero;
