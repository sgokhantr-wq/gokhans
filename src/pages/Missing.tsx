import { url } from '../routes.ts'

export function Missing() {
  return (
    <main id="main" className="missing" data-ground="sun">
      <h1>There’s no job at this address.</h1>
      <p>The page may have moved when I rebuilt the site.</p>
      <p className="hero-links">
        <a className="button" href={url()}>
          Go to the home page
        </a>
      </p>
    </main>
  )
}
