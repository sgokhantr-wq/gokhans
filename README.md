# gokhan.sahin — personal website

Personal site of Gokhan Sahin: systems designer & tools builder for manufacturing
(ERP architecture, production planning, data pipelines, AI automation).

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS · framer-motion · recharts · three.js

## Pages

| Route | What it is |
|---|---|
| `/` | Home — animated terminal, system architecture map, tools bento, stats |
| `/live-demo` | Interactive production-planning simulators (MRP, BOM netting, digital twin) |
| `/centaurus` | Centaurus AI — self-hosted quote-automation agent showcase (three.js) |
| `/skills` | Full skill profile: systems design, tool building, operations leadership |
| `/portfolio` | Case studies: Problem → System → Tool → Result |
| `/contact` | Contact info + form (opens a prefilled email — no backend needed) |

Heavy pages (`/live-demo`, `/centaurus`) are lazy-loaded so the home page stays light.

## Development

```bash
npm install
npm run dev       # local dev server
npm run build     # typecheck + production build to dist/
npm run preview   # serve the production build locally
```

Routing uses `HashRouter`, so the built `dist/` works on any static host with no
server-side rewrite rules.
