import { BEFORE, NOW, type Project } from '../content/work.ts'
import { SITE } from '../content/site.ts'
import { url } from '../routes.ts'

/** How far off each version of the forecast was. */
function Errors() {
  const rows = [
    ['Learned habits', 34],
    ['Plain terms', 26],
  ] as const
  return (
    <figure className="shows errors">
      <dl>
        {rows.map(([name, days]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              <b>{days}</b> days off
              <i style={{ width: `${(days / 34) * 100}%` }} />
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  )
}

/** A hundred finished jobs, 79 of them inside the range. */
function Range() {
  return (
    <figure className="shows range">
      <div role="img" aria-label="100 dots, 79 of them filled.">
        {Array.from({ length: 100 }, (_, i) => (
          <i key={i} data-in={i < 79} />
        ))}
      </div>
    </figure>
  )
}

function Shows({ demo, chart }: Project) {
  if (demo) {
    return (
      <a className="shows" data-demo={demo.id} href={url(`#${demo.id}`)}>
        <img src={url(`stills/${demo.id}.webp`)} alt={demo.alt} width="1800" height="1200" loading="lazy" decoding="async" />
        <span>{demo.link}</span>
      </a>
    )
  }
  return chart === 'errors' ? <Errors /> : <Range />
}

export function Work() {
  return (
    <main id="main" className="page" data-ground="paper">
      <header className="page-top">
        <h1>What I’ve built, and how I know it works</h1>
        <p>
          Since 2026 I’ve worked for a commercial HVAC and mechanical contractor, now as {SITE.role}. Before that I worked in
          planning, for aerospace, automotive and food companies.
        </p>
      </header>

      <div className="rows">
        {NOW.map((p) => (
          <article key={p.id} id={p.id}>
            <h2>{p.title}</h2>
            <div>
              {p.text.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
            <Shows {...p} />
          </article>
        ))}
      </div>

      <section className="before" aria-labelledby="before">
        <h2 id="before">Before that</h2>
        {BEFORE.map((b) => (
          <article key={b.company}>
            <h3>
              {b.company}
              <span>
                From {b.from}, {b.place}
              </span>
            </h3>
            <p className="before-made">{b.made}</p>
            <div>
              {b.text.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          </article>
        ))}
      </section>
    </main>
  )
}
