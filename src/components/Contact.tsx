import { SITE } from '../content/site.ts'
import { url, type RouteId } from '../routes.ts'

/** Where every page ends: the same town after dark, and how to reach me. */
export function Contact({ route }: { route: RouteId }) {
  return (
    <section className="closing" id="contact" data-ground="late" data-hour="20.5">
      <picture>
        <source media="(max-width: 48rem)" srcSet={url('stills/night-tall.webp')} width="1350" height="1950" />
        <img
          src={url('stills/night.webp')}
          alt="The town after dark. The windows are lit and the vans are parked."
          width="3000"
          height="1500"
          loading="lazy"
          decoding="async"
        />
      </picture>
      <div className="closing-words">
        <h2>Outgrowing the way you work?</h2>
        <div>
          <p>Tell me how your days run now, and where they get stuck. I’d like to hear about it.</p>
          <p className="hero-links">
            {SITE.email && (
              <a className="button light" href={`mailto:${SITE.email}`}>
                Email me
              </a>
            )}
            <a className={SITE.email ? 'button deep' : 'button light'} href={SITE.linkedin}>
              Message me on LinkedIn
            </a>
            <a className="button deep" href={url(SITE.resume.file)} download={SITE.resume.saveAs}>
              Resume (PDF, {SITE.resume.dated})
            </a>
          </p>
        </div>
      </div>
      <footer>
        <p>{route === 'demos' ? 'The town, its jobs and its records are made up. The questions are real.' : 'The town is made up. The work is real.'}</p>
        <nav aria-label="Footer">
          <a href={url()}>Home</a>
          <a href={url('work/')}>Work</a>
          <a href={url('about/')}>About</a>
          <a href={url('demos/')}>Demos</a>
        </nav>
      </footer>
    </section>
  )
}
