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
        <h2>
          <time dateTime="20:30">8:30 PM</time>
          <span>Tell me how your day runs.</span>
        </h2>
        <div>
          <p>
            I trained as a management engineer, planned production for cars and aerospace, and now run operations and the
            systems behind them. If any of this sounds like your day, I’d like to hear about it.
          </p>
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
        <p>{route === 'home' ? 'The town, its jobs and its records are made up. The questions are real.' : 'The town is made up. The work is real.'}</p>
        <nav aria-label="Footer">
          <a href={url()}>Home</a>
          <a href={url('work/')}>Work</a>
          <a href={url('about/')}>About</a>
        </nav>
      </footer>
    </section>
  )
}
