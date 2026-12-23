import { JOBS, NOW, TOOLS, type Project } from '../content/work.ts'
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
      <a className="shows" data-demo={demo.id} href={url(`demos/#${demo.id}`)}>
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
          I’ve worked in construction since 2026, now as {SITE.role}. Before that I worked in planning, in aerospace,
          automotive and food.
        </p>
      </header>

      <div className="rows">
        {NOW.map((p) => (
          <article key={p.id} id={p.id}>
            <div className="row-head">
              <h2>{p.title}</h2>
              <p>{p.shows}</p>
            </div>
            <div>
              {p.text.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
            <Shows {...p} />
          </article>
        ))}
      </div>

      <section className="before" aria-labelledby="tools">
        <h2 id="tools">More tools I’ve built</h2>
        {TOOLS.map((t) => (
          <article key={t.title} className="tool">
            <h3>{t.title}</h3>
            <p>{t.text}</p>
          </article>
        ))}
      </section>

      <section className="before" aria-labelledby="before">
        <h2 id="before">Before that</h2>
        {JOBS.filter((j) => j.more).map((j) => (
          <article key={j.title}>
            <h3>{j.title}</h3>
            <p className="before-field">
              {j.field}, {j.place}
              <span>{j.when}</span>
            </p>
            <div>
              {j.more!.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          </article>
        ))}
      </section>
    </main>
  )
}
