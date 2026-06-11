import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Bot, GitBranch, Eye, FileSpreadsheet } from 'lucide-react';

type CaseStudy = {
    icon: React.ElementType;
    title: string;
    problem: string;
    system: string;
    tools: string;
    tags: string[];
    results: string[];
};

const caseStudies: CaseStudy[] = [
    {
        icon: Bot,
        title: 'Centaurus AI — Quote Automation Agent',
        problem: 'Sales engineers spent hours translating free-form customer inquiry emails into structured quotes, re-keying part numbers and prices by hand.',
        system: 'An email-to-quote pipeline: inbox watcher → LLM extraction layer (fine-tuned open-source models, self-hosted) → catalog matching against the ERP → human review gate before anything is sent.',
        tools: 'Model fine-tuning and deployment, extraction prompts, BC catalog matcher, draft-quote generator.',
        tags: ['LLaMA', 'Python', 'D365 BC', 'On-prem'],
        results: ['Quotes drafted in seconds, not hours', 'Running in production at my current workplace', 'Humans approve — AI drafts'],
    },
    {
        icon: GitBranch,
        title: 'Automated PO Issuance System',
        problem: 'Stockouts kept recurring because reorder decisions relied on static reorder points and a weekly manual review of inventory reports.',
        system: 'A replenishment loop around Business Central: inventory monitor → reorder-point engine that accounts for lead-time variability → PO drafting service → planner approval.',
        tools: 'Python monitoring service, lead-time statistics model, BC API integration, SQL reporting.',
        tags: ['Python', 'Business Central API', 'SQL'],
        results: ['Reduced stockouts by 24%', 'Saved 12 hrs/week of manual review'],
    },
    {
        icon: Eye,
        title: 'Legacy Vision Scraper',
        problem: 'Shipping data lived inside a 15-year-old AS/400 terminal emulator with no API, no export, and no vendor support — re-typed daily by hand.',
        system: 'A desktop vision agent: screen capture → OpenCV template matching to locate fields → OCR extraction → validation rules → clean CSV handoff to the ERP.',
        tools: 'PyAutoGUI navigation scripts, OpenCV matchers, OCR pipeline, validation layer.',
        tags: ['OpenCV', 'PyAutoGUI', 'OCR'],
        results: ['100% data accuracy', 'Eliminated manual entry entirely'],
    },
    {
        icon: FileSpreadsheet,
        title: 'Inventory Aging Analysis',
        problem: 'Slow-moving capital was invisible: transaction ledgers existed, but nobody could see which inventory had quietly stopped turning.',
        system: 'A SQL data model transforming raw transaction ledgers into aging buckets (0-30, 31-60, 61-90, 90+), refreshed on an automated monthly cadence with finance-ready outputs.',
        tools: 'SQL Server model, bucket classification logic, automated monthly report.',
        tags: ['SQL Server', 'Data Modeling', 'Finance'],
        results: ['$200K of inventory released', 'Monthly report runs itself'],
    },
];

const CaseCard: React.FC<{ cs: CaseStudy; index: number }> = ({ cs, index }) => {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, margin: '-60px' });
    const Icon = cs.icon;
    return (
        <motion.article
            ref={ref}
            initial={{ opacity: 0, y: 40 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: (index % 2) * 0.1, ease: 'easeOut' }}
            className="panel panel-hover flex h-full flex-col p-7"
        >
            <div className="flex items-center gap-4">
                <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-2.5">
                    <Icon className="h-5 w-5 text-emerald-400" />
                </div>
                <h3 className="font-display text-lg font-semibold leading-snug text-white">{cs.title}</h3>
            </div>

            <dl className="mt-6 flex-1 space-y-4 text-sm leading-relaxed">
                <div>
                    <dt className="font-mono text-[11px] uppercase tracking-widest text-amber-400/80">The problem</dt>
                    <dd className="mt-1 text-zinc-400">{cs.problem}</dd>
                </div>
                <div>
                    <dt className="font-mono text-[11px] uppercase tracking-widest text-sky-400/80">The system I designed</dt>
                    <dd className="mt-1 text-zinc-400">{cs.system}</dd>
                </div>
                <div>
                    <dt className="font-mono text-[11px] uppercase tracking-widest text-emerald-400/80">The tools I built</dt>
                    <dd className="mt-1 text-zinc-400">{cs.tools}</dd>
                </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-2">
                {cs.tags.map((tag) => (
                    <span key={tag} className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-zinc-400">
                        {tag}
                    </span>
                ))}
            </div>

            <div className="mt-5 space-y-2 border-t border-white/[0.06] pt-4">
                {cs.results.map((r) => (
                    <div key={r} className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0 text-emerald-400" />
                        <span className="font-mono text-xs text-emerald-400">{r}</span>
                    </div>
                ))}
            </div>
        </motion.article>
    );
};

const Portfolio: React.FC = () => {
    return (
        <div className="relative min-h-screen">
            <div className="grid-bg pointer-events-none absolute inset-0" />
            <div className="pointer-events-none absolute left-1/2 top-0 h-[300px] w-[700px] -translate-x-1/2 rounded-full bg-emerald-500/[0.04] blur-3xl" />

            <section className="container relative z-10 mx-auto px-4 py-20">
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7 }}
                    className="mb-14 max-w-3xl"
                >
                    <span className="eyebrow">Case Studies</span>
                    <h1 className="mt-4 font-display text-4xl font-bold leading-tight tracking-tight text-white md:text-5xl">
                        Problem → <span className="text-sky-400">System</span> → <span className="text-emerald-400">Tool</span> → Result
                    </h1>
                    <p className="mt-5 text-lg leading-relaxed text-zinc-400">
                        Every project follows the same arc: find the bottleneck, design the system around it,
                        then build the tool that makes it permanent. Here are four that shipped.
                    </p>
                </motion.div>

                <div className="grid gap-5 lg:grid-cols-2">
                    {caseStudies.map((cs, i) => (
                        <CaseCard key={cs.title} cs={cs} index={i} />
                    ))}
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="mt-16 text-center"
                >
                    <p className="text-zinc-500">Want the full architecture walkthrough on any of these?</p>
                    <Link to="/contact"
                        className="mt-5 inline-flex items-center rounded-xl bg-emerald-400 px-7 py-3 font-semibold text-ink-950 transition-all hover:bg-emerald-300">
                        Let's talk
                        <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                </motion.div>
            </section>
        </div>
    );
};

export default Portfolio;
