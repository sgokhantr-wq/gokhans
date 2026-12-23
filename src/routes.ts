import { SITE } from './content/site.ts'

export type RouteId = 'home' | 'work' | 'about' | 'demos' | 'missing'

export interface Route {
  id: RouteId
  /** Path under the site root, with a trailing slash. Empty for the home page. */
  path: string
  title: string
  description: string
}

export const ROUTES: Route[] = [
  {
    id: 'home',
    path: '',
    title: `${SITE.name}, ${SITE.role}`,
    description:
      'Gokhan Sahin designs the systems and tools growing companies run on: system design, tool design, standard workflows and scaling, from planning to payment.',
  },
  {
    id: 'work',
    path: 'work/',
    title: `Work, ${SITE.name}`,
    description:
      'A field-service ERP used by about 90 people, a mobile app inside a messaging app, purchase-to-pay, an AI assistant that refuses to guess, and earlier manufacturing work.',
  },
  {
    id: 'about',
    path: 'about/',
    title: `About ${SITE.name}`,
    description:
      'Director of Operations and Business Systems. Management engineer, Six Sigma Green Belt, with work in food, automotive, aerospace and construction.',
  },
  {
    id: 'demos',
    path: 'demos/',
    title: `One working day in 3D, ${SITE.name}`,
    description:
      'Six 3D demos you can play with: a town with four crews, two weeks of capacity, a parts list, a rooftop swap, purchase to payment, and an assistant that won’t guess.',
  },
  {
    id: 'missing',
    path: '404.html',
    title: `Page not found, ${SITE.name}`,
    description: 'This page does not exist.',
  },
]

/** Where old addresses of the home page lead now: the first site used /#/page, the second kept its demos there. */
const MOVED: Record<string, string> = {
  '#/fieldops': 'work/',
  '#/portfolio': 'work/',
  '#/centaurus': 'work/#assistant',
  '#/live-demo': 'demos/#plan',
  '#/skills': 'about/#skills',
  '#/contact': '#contact',
  ...Object.fromEntries(['dawn', 'plan', 'build', 'field', 'pay', 'ask'].map((id) => [`#${id}`, `demos/#${id}`])),
}

const BASE = import.meta.env.BASE_URL

/** Address of a page or a public file, whichever root the site is served from. */
export const url = (path = ''): string => BASE + path

export function routeFor(pathname: string): Route {
  const path = pathname.slice(BASE.length).replace(/index\.html$/, '')
  const clean = path && !path.endsWith('/') && !path.endsWith('.html') ? `${path}/` : path
  return ROUTES.find((r) => r.path === clean) ?? ROUTES[ROUTES.length - 1]
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** The head tags of one page, as HTML. */
export function headFor(route: Route): string {
  const address = SITE.url + route.path
  const tags = [
    `<title>${escape(route.title)}</title>`,
    `<meta name="description" content="${escape(route.description)}" />`,
  ]
  if (route.id === 'missing') return [...tags, '<meta name="robots" content="noindex" />'].join('\n    ')
  tags.push(
    `<link rel="canonical" href="${address}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${SITE.name}" />`,
    `<meta property="og:url" content="${address}" />`,
    `<meta property="og:title" content="${escape(route.title)}" />`,
    `<meta property="og:description" content="${escape(route.description)}" />`,
    `<meta property="og:image" content="${SITE.url}og.jpg" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
  )
  if (route.id === 'home') {
    const person = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: SITE.name,
      jobTitle: SITE.role,
      url: SITE.url,
      sameAs: [SITE.linkedin],
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'Istanbul Technical University' },
      knowsLanguage: ['en', 'es', 'tr'],
    }
    tags.push(
      `<script type="application/ld+json">${JSON.stringify(person)}</script>`,
      // Send old addresses to the page that replaced them.
      `<script>(function(){var m=${JSON.stringify(MOVED)}[location.hash];if(m)location.replace('${BASE}'+m)})()</script>`,
    )
  }
  return tags.join('\n    ')
}
