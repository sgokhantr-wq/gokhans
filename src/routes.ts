import { SITE } from './content/site.ts'

export type RouteId = 'home' | 'work' | 'about' | 'missing'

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
      'Gokhan Sahin runs operations and builds the systems behind them. See a working day in miniature: scheduling, capacity, assemblies, field crews, purchasing and AI, in 3D.',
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
      'Director of Operations and Business Systems. Management engineer, Six Sigma Green Belt, with planning work in food, automotive, aerospace and field service.',
  },
  {
    id: 'missing',
    path: '404.html',
    title: `Page not found, ${SITE.name}`,
    description: 'This page does not exist.',
  },
]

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
      // Links to the previous site used /#/page addresses. Send them to the page that replaced them.
      `<script>(function(){var m={'#/fieldops':'work/','#/portfolio':'work/','#/centaurus':'work/#assistant','#/live-demo':'#plan','#/skills':'about/','#/contact':'#contact'}[location.hash];if(m)location.replace('${BASE}'+m)})()</script>`,
    )
  }
  return tags.join('\n    ')
}
