# gokhans

Personal website of Gokhan Sahin, Director of Operations and Business Systems.

**Live:** https://gokhans.vercel.app/ (copy: https://sgokhantr-wq.github.io/gokhans/)

The home page says what Gokhan does well: system design, tool design, standardizing workflows and scaling
companies. One 3D picture goes with it. The same 384 blocks start as five heaps and become a system, a pair of
tools, a workflow and a growing company as the reader scrolls. Work has the projects behind it, About the places
and the skills.

The Demos page is one working day in miniature. Each section is an hour, a question that comes up then, and a 3D
answer to play with:

| Hour | Question | Demo |
|---|---|---|
| 6:00 AM | How does the day run? | A town with four crews. Drag the clock, make a job run late, replan. |
| 7:00 AM | Can we take one more job? | Jobs as blocks under a glass ceiling of crew hours |
| 9:30 AM | Do we have the parts? | A connector that comes apart, with its parts list netted against stock |
| 1:15 PM | How's it going out there? | A rooftop swap, reported from a phone |
| 3:30 PM | Are we paying for what we got? | Order, receipt, bill and payment, mirrored in the books |
| 6:00 PM | What happened on that job? | 720 records that stand up when they know the answer |

The town, its jobs and its records are made up. The numbers about real work were measured.

## Built with

React 19, TypeScript, Vite, three.js and plain CSS. Every page is rendered to HTML at build time, so it reads
without JavaScript. three.js loads afterwards, one scene at a time, as each comes near the screen.

## Where things are

| Path | What it holds |
|---|---|
| `src/pages/` | Home, Work, About, Demos and the 404 page |
| `src/content/` | The words. `site.ts`: name, title, links. `strengths.ts`: the four strengths. `work.ts`: projects, jobs, places, skills |
| `src/strengths/` | The blocks: where each one goes (`formations.ts`) and how they get there (`scene.ts`) |
| `src/demos/` | One folder per demo: the scene, its controls, and its rules as plain functions |
| `src/three/` | What the scenes share: the drawing loop, lens blur, picking, modelling helpers |
| `src/styles/` | The CSS |
| `public/stills/` | Photos of the scenes, for Work, the page ends, and browsers that can't draw 3D |
| `tests/` | Tests for the rules behind the demos and the blocks |

## Commands

```bash
npm install
npm run dev       # work on it
npm test          # the rules behind the demos and the blocks
npm run lint      # code style, and nothing private in the text
npm run build     # finished pages in dist/
npm run preview   # serve dist/ at http://127.0.0.1:4173
npm run check     # open the live site in Chrome, walk every page, report problems
npm run stills    # photograph the scenes again after changing one
```

`npm run check -- http://127.0.0.1:4173/` checks a local copy. `check` and `stills` need Google Chrome; set
`CHROME` if it isn't in the usual Windows place.

## Keeping names out

`npm run lint` fails on amounts of money, on numbers that look like job numbers, and on any name listed in
`names.local`. That file holds one regular expression per line, such as `/\bAcme\b/`. Git ignores it, so the
list never leaves your computer.

## Publishing

Every push to `main` goes live twice: Vercel serves it at the root, and `.github/workflows/deploy.yml`
publishes it to GitHub Pages under `/gokhans/`. `vite.config.ts` works out which address it is building for.
Old links (`/#/portfolio`, `/#plan` and the rest) lead to the page that replaced them.
