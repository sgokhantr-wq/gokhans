/** The time shown in the header: always the time in the part of the day that is on screen. */
type Listener = () => void

const listeners = new Set<Listener>()
const hours = new Map<string, number>()
let current = ''
const tellAll = () => listeners.forEach((l) => l())

export const dayClock = {
  get: (): number => hours.get(current) ?? 6,
  /** The header says which part of the day is under it, and when that part starts. */
  show(part: string, starts: number): void {
    current = part
    if (!hours.has(part)) hours.set(part, starts)
    tellAll()
  },
  /** A part says what time it is there now. */
  tell(part: string, hour: number): void {
    hours.set(part, hour)
    if (part === current) tellAll()
  },
  listen(l: Listener): () => void {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}
