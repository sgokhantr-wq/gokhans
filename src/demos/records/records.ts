/** A month of made-up job records, and four questions answered from them and nothing else. */
import { seeded } from '../../three/random.ts'

export type Kind = 'visit' | 'hours' | 'part' | 'photo'

export interface Entry {
  id: number
  /** 0 to 19, the working days of the month. */
  day: number
  place: string
  kind: Kind
  crew: number
  text: string
  hours?: number
  part?: string
  shows?: string
}

const PLACES = ['school', 'clinic', 'hotel', 'tower', 'bakery', 'library', 'gym', 'theater', 'market']
const DAYS = 20
const PARTS = [['filter', 0.15], ['belt', 0.4], ['valve', 0.62], ['thermostat', 0.8], ['fan motor', 1]] as const
const VIEWS = ['the rooftop unit', 'the control panel', 'the roof', 'the ductwork', 'the nameplate', 'the finished job']

/** The month is a March that starts on a Monday the 2nd. */
export const date = (day: number): string => `Mar ${2 + Math.floor(day / 5) * 7 + (day % 5)}`

function write(): Entry[] {
  const rnd = seeded(41)
  const all: Entry[] = []
  for (let day = 0; day < DAYS; day++) {
    PLACES.forEach((place, p) => {
      const crew = 1 + ((day + p) % 4)
      const hours = 1.5 + Math.floor(rnd() * 13) / 2
      const roll = rnd()
      const part = PARTS.find(([, upTo]) => roll < upTo)![0]
      const count = 1 + Math.floor(rnd() * 4)
      const shows = VIEWS[Math.floor(rnd() * VIEWS.length)]
      const base = { day, place, crew }
      const start = 7 + Math.floor(rnd() * 5)
      all.push(
        { ...base, id: all.length, kind: 'visit', text: `Crew ${crew} arrived at ${start > 12 ? start - 12 : start}:${rnd() < 0.5 ? '10' : '40'}` },
        { ...base, id: all.length + 1, kind: 'hours', hours, text: `Crew ${crew}, ${hours} hours` },
        { ...base, id: all.length + 2, kind: 'part', part, text: `${count} ${part}${count > 1 ? 's' : ''}` },
        { ...base, id: all.length + 3, kind: 'photo', shows, text: `Photo of ${shows}` },
      )
    })
  }
  return all
}

export const RECORDS: readonly Entry[] = Object.freeze(write().map((r) => Object.freeze(r)))

export interface Question {
  asks: string
  /** Which records know something about it. */
  finds: (r: Entry) => boolean
  /** The answer, worked out from those records. */
  answer: (found: Entry[]) => string
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const word = (n: number) => WORDS[n] ?? String(n)
const the = (place: string) => `the ${place}`

export const QUESTIONS: Question[] = [
  {
    asks: 'Hours at the school last week?',
    finds: (r) => r.kind === 'hours' && r.place === 'school' && r.day >= 15,
    answer: (found) => `${found.reduce((sum, r) => sum + r.hours!, 0)} hours, over ${word(found.length)} days.`,
  },
  {
    asks: 'Where did we change filters this month?',
    finds: (r) => r.part === 'filter',
    answer(found) {
      const times = new Map<string, number>()
      found.forEach((r) => times.set(r.place, (times.get(r.place) ?? 0) + 1))
      const [[most, n]] = [...times].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      return `At ${word(times.size)} places, ${found.length} times in all. Most often at ${the(most)}: ${word(n)} times.`
    },
  },
  {
    asks: 'Is there a photo of the hotel roof?',
    finds: (r) => r.kind === 'photo' && r.place === 'hotel' && r.shows === 'the roof',
    answer: (found) => `Yes, ${word(found.length)}. The latest is from ${date(Math.max(...found.map((r) => r.day)))}.`,
  },
  {
    asks: 'What did the tower complain about?',
    finds: (r) => r.place === 'tower' && /complain/i.test(r.text),
    answer: () => '',
  },
]

export const UNKNOWN = 'None of the records mention a complaint. I won’t guess.'

export function ask(q: Question): { found: Entry[]; answer: string } {
  const found = RECORDS.filter(q.finds)
  return { found, answer: found.length ? q.answer(found) : UNKNOWN }
}
