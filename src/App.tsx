import React, { Suspense, lazy } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Linkedin, Mail, TerminalSquare } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Portfolio from './components/Portfolio';
import Contact from './components/Contact';
import SkillSet from './components/SkillSet';

// Heavy pages (recharts / three.js) load on demand so the home page stays light
const ProductionPlanningDemo = lazy(() => import('./components/ProductionPlanningDemo'));
const CentaurusAI = lazy(() => import('./components/CentaurusAI'));

const PageLoader: React.FC = () => (
    <div className="flex min-h-[60vh] items-center justify-center">
        <span className="font-mono text-sm text-zinc-500">
            loading<span className="animate-blink text-emerald-400">_</span>
        </span>
    </div>
);

const ScrollToTop = () => {
    const { pathname } = useLocation();
    React.useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
};

const Footer: React.FC = () => (
    <footer className="border-t border-white/[0.06] bg-ink-900">
        <div className="container mx-auto px-4 py-12">
            <div className="flex flex-col items-center justify-between gap-8 md:flex-row md:items-start">
                <div className="text-center md:text-left">
                    <div className="flex items-center justify-center gap-2.5 md:justify-start">
                        <div className="rounded-lg border border-emerald-400/25 bg-emerald-400/10 p-1.5">
                            <TerminalSquare size={16} className="text-emerald-400" />
                        </div>
                        <span className="font-display text-base font-semibold text-white">
                            gokhan<span className="text-emerald-400">.sahin</span>
                        </span>
                    </div>
                    <p className="mt-3 max-w-xs text-sm leading-relaxed text-zinc-500">
                        Systems designer & tools builder for manufacturing.
                        Turning signals into decisions.
                    </p>
                </div>

                <div className="flex gap-12 text-sm">
                    <div className="space-y-2.5">
                        <p className="font-mono text-xs uppercase tracking-widest text-zinc-600">Explore</p>
                        <Link to="/live-demo" className="block text-zinc-400 transition-colors hover:text-emerald-400">Live Demo</Link>
                        <Link to="/centaurus" className="block text-zinc-400 transition-colors hover:text-emerald-400">Centaurus AI</Link>
                        <Link to="/skills" className="block text-zinc-400 transition-colors hover:text-emerald-400">Skills</Link>
                        <Link to="/portfolio" className="block text-zinc-400 transition-colors hover:text-emerald-400">Work</Link>
                    </div>
                    <div className="space-y-2.5">
                        <p className="font-mono text-xs uppercase tracking-widest text-zinc-600">Connect</p>
                        <a href="mailto:gokusahin@gmail.com" className="flex items-center gap-2 text-zinc-400 transition-colors hover:text-emerald-400">
                            <Mail size={14} /> Email
                        </a>
                        <a href="https://www.linkedin.com/in/gokhan-sahin-417b8a171/" target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-2 text-zinc-400 transition-colors hover:text-emerald-400">
                            <Linkedin size={14} /> LinkedIn
                        </a>
                        <a href="/resume.pdf" download="Gokhan_Sahin_Resume.pdf" className="block text-zinc-400 transition-colors hover:text-emerald-400">
                            Resume (PDF)
                        </a>
                    </div>
                </div>
            </div>

            <div className="mt-10 border-t border-white/[0.06] pt-6 text-center font-mono text-xs text-zinc-600">
                © {new Date().getFullYear()} Gokhan Sahin · designed & built by me, naturally
            </div>
        </div>
    </footer>
);

const App: React.FC = () => {
    return (
        <HashRouter>
            <ScrollToTop />
            <div className="flex min-h-screen flex-col bg-ink-950 text-zinc-300">
                <Navbar />
                <main className="flex-grow pt-16">
                    <Suspense fallback={<PageLoader />}>
                        <Routes>
                            <Route path="/" element={<Hero />} />
                            <Route path="/live-demo" element={<ProductionPlanningDemo />} />
                            <Route path="/centaurus" element={<CentaurusAI />} />
                            <Route path="/skills" element={<SkillSet />} />
                            <Route path="/portfolio" element={<Portfolio />} />
                            <Route path="/contact" element={<Contact />} />
                        </Routes>
                    </Suspense>
                </main>
                <Footer />
            </div>
        </HashRouter>
    );
};

export default App;
