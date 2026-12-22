import { Contact } from './components/Contact.tsx'
import { Header } from './components/Header.tsx'
import { About } from './pages/About.tsx'
import { Home } from './pages/Home.tsx'
import { Missing } from './pages/Missing.tsx'
import { Work } from './pages/Work.tsx'
import type { Route, RouteId } from './routes.ts'

const PAGES: Record<RouteId, () => React.JSX.Element> = { home: Home, work: Work, about: About, missing: Missing }

export default function App({ route }: { route: Route }) {
  const Page = PAGES[route.id]
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header route={route.id} />
      <Page />
      <Contact route={route.id} />
    </>
  )
}
