import { ROUTE, SKILLS } from '../content/work.ts'

const GROUNDS = ['morning', 'sun', 'noon', 'gold', 'night']

export function About() {
  return (
    <main id="main" className="page">
      <header className="page-top" data-ground="paper">
        <h1>Half operations, half software</h1>
        <p>
          I trained as a management engineer. Since then I’ve gone from using planning systems, to extending them, to
          building one. Now I’m Director of Operations and Business Systems, so I do both: run the operation, and write
          what it runs on.
        </p>
      </header>

      <section className="route" aria-label="Where I’ve worked and studied">
        <ol>
          {ROUTE.map((s, i) => (
            <li key={s.place} data-ground={GROUNDS[i]} className={`ground-${GROUNDS[i]}`}>
              <h2>{s.place}</h2>
              <div>
                {s.what.map((w) => (
                  <p key={w}>{w}</p>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="thirds" id="skills" data-ground="paper" aria-labelledby="skills-title">
        <h2 id="skills-title">What I work with</h2>
        <div>
          {SKILLS.map((s) => (
            <article key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </article>
          ))}
        </div>
        <p className="also">I speak English, Spanish and Turkish, and I’m a certified Six Sigma Green Belt.</p>
      </section>
    </main>
  )
}
