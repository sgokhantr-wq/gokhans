import { Part } from '../components/Part.tsx'
import { CapacityDemo } from '../demos/capacity/CapacityDemo.tsx'
import { ConnectorDemo } from '../demos/connector/ConnectorDemo.tsx'
import { DayDemo } from '../demos/day/DayDemo.tsx'
import { LedgerDemo } from '../demos/ledger/LedgerDemo.tsx'
import { RecordsDemo } from '../demos/records/RecordsDemo.tsx'
import { RooftopDemo } from '../demos/rooftop/RooftopDemo.tsx'
import { url } from '../routes.ts'

/** One working day in 3D: six questions, each with an answer you can play with. */
export function Demos() {
  return (
    <main id="main">
      <section className="hero" id="dawn" data-ground="dawn" data-hour="6">
        <div className="hero-words">
          <h1>One working day, in miniature</h1>
          <div>
            <p>
              Six questions that come up when you run operations, each with an answer you can play with. Every part of it
              works. Try breaking it.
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
        <DayDemo />
      </section>

      <Part
        id="plan"
        ground="morning"
        hour={7}
        title="Can we take one more job?"
        words={
          <p>
            Each block is a job, stacked on the day it’s promised for. The glass is every hour the crews have. Whatever
            pokes through is a promise nobody can keep.
          </p>
        }
        real={
          <p>
            In the ERP I built, one list of demand feeds the planning board, the calendar, the map and the capacity view.
            Book a day off, and nobody can schedule you on it.
          </p>
        }
      >
        <CapacityDemo />
      </Part>

      <Part
        id="build"
        ground="sun"
        hour={9.5}
        title="Do we have the parts?"
        words={<p>One small connector is 43 pieces. Say how many you want to build, and see what’s missing.</p>}
        real={
          <p>
            In aerospace I worked with more than 900 part numbers and parts lists up to five levels deep, and led the move
            to a new ERP, Microsoft Dynamics 365 Business Central. (This connector is a generic one, modeled for this page.)
          </p>
        }
      >
        <ConnectorDemo />
      </Part>

      <Part
        id="field"
        ground="noon"
        hour={13.25}
        title="How’s it going out there?"
        words={
          <p>
            Crews already live in their messages, so I put the job there. Tap through a rooftop swap, and watch the office
            find out without calling anyone.
          </p>
        }
        real={
          <p>
            We built this mobile layer inside the messaging app the crews already use. A new job reaches them in about five
            minutes. It used to take two and a half hours.
          </p>
        }
      >
        <RooftopDemo />
      </Part>

      <Part
        id="pay"
        ground="gold"
        hour={15.5}
        title="Are we paying for what we got?"
        words={
          <p>
            Four papers have to agree. Each one stands on its copy in the books, so nobody types it twice. Send a truck
            that’s a few boxes short, and see what happens to the bill.
          </p>
        }
        real={
          <p>
            Orders, receipts, bills and payments run in the ERP, and QuickBooks Online mirrors them. I also moved the
            company’s books into a new QuickBooks Online company.
          </p>
        }
      >
        <LedgerDemo />
      </Part>

      <Part
        id="ask"
        ground="night"
        hour={18}
        title="What happened on that job?"
        words={
          <p>
            Ask in plain words. Every record hears the question, and only the ones that know the answer stand up. If none
            do, it says so.
          </p>
        }
        real={
          <p>
            The assistant I built can read the company’s records and can’t change them. I tried 31 attacks on it, and all 31
            were blocked. It has also described more than 30,000 jobsite photos.
          </p>
        }
      >
        <RecordsDemo />
      </Part>
    </main>
  )
}
