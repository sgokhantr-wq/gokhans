import { HABITS, JOBS, STUDIES } from '../content/work.ts'
import { SITE } from '../content/site.ts'
import { STRENGTHS } from '../content/strengths.ts'
import { Backdrop } from '../demos/day/Backdrop.tsx'
import { url } from '../routes.ts'
import { Strengths } from '../strengths/Strengths.tsx'

/** The demos, by the question each one answers. */
const DEMOS = [
  { id: 'plan', ground: 'morning', question: 'Can we take one more job?' },
  { id: 'build', ground: 'sun', question: 'Do we have the parts?' },
  { id: 'field', ground: 'noon', question: 'How’s it going out there?' },
  { id: 'pay', ground: 'gold', question: 'Are we paying for what we got?' },
  { id: 'ask', ground: 'night', question: 'What happened on that job?' },
]

export function Home() {
  return (
    <main id="main">
      <section className="hero front" data-ground="dawn">
        <div className="hero-words">
          <h1>I design the systems and tools growing companies run on.</h1>
          <div>
            <p>
              I’m {SITE.name}, {SITE.role}. I find where work gets stuck, settle on one good way to do it, and build the
              tool that makes it easy.
            </p>
            <p className="hero-links">
              <a className="button light" href={url('work/')}>
                See my work
              </a>
              <a className="button deep" href="#contact">
                Get in touch
              </a>
            </p>
          </div>
        </div>
        <Backdrop above=".hero-words" below=".panel" />
        <nav className="panel" aria-label="What I do well">
          {STRENGTHS.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              <b>{s.name}</b>
              <span>{s.short}</span>
            </a>
          ))}
        </nav>
      </section>

      <Strengths />

      <section className="posts" data-ground="paper" aria-labelledby="posts">
        <div className="two">
          <h2 id="posts">Four industries, the same kind of problem</h2>
          <p>
            I’ve worked in food in Istanbul, automotive in Mexico and aerospace in Los Angeles. Now I run operations in
            construction. The products change. The way work gets stuck doesn’t.
          </p>
        </div>
        <ol>
          {[...JOBS, STUDIES].map((j) => (
            <li key={j.title}>
              <h3>{j.title}</h3>
              <p>
                {[j.field, j.place].filter(Boolean).join(', ')}
                <span>{j.when}</span>
              </p>
              <p>{j.did}</p>
            </li>
          ))}
        </ol>
        <p className="hero-links">
          <a className="button" href={url('work/')}>
            See what I built
          </a>
          <a className="plain" href={url('about/')}>
            More about me
          </a>
        </p>
      </section>

      <section className="thirds ground-sun" data-ground="sun" aria-labelledby="habits">
        <h2 id="habits">How I work</h2>
        <div>
          {HABITS.map((h) => (
            <article key={h.title}>
              <h3>{h.title}</h3>
              <p>{h.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="tryit" data-ground="paper" aria-labelledby="tryit">
        <div className="two">
          <h2 id="tryit">Try it yourself</h2>
          <p>
            I built one working day in 3D, with a question for each part of it. Level the crews, send a truck that’s a few
            boxes short, ask the records. <a href={url('demos/')}>Start at 6 AM</a>
          </p>
        </div>
        <ul>
          {DEMOS.map((d) => (
            <li key={d.id}>
              <a className={`ground-${d.ground}`} href={url(`demos/#${d.id}`)}>
                <span>{d.question}</span>
                <img src={url(`stills/${d.id}.webp`)} alt="" width="1800" height="1200" loading="lazy" decoding="async" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
