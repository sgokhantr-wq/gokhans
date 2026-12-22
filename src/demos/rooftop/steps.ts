/** One job as the crew sees it in their messages, and as the office sees it on the board. */

export interface Step {
  /** What the assistant writes to the crew. */
  says: string
  /** The button under that message, and the crew's reply once they tap it. */
  action: string
  reply: string
  /** The hour the office sees, and the status next to it. */
  hour: number
  office: string
}

export const STEPS: Step[] = [
  { says: 'School, rooftop unit 3. The old one comes off, the new one goes on.', action: 'Clock in', reply: 'Clocked in', hour: 13.25, office: 'Crew is on site' },
  { says: 'You’re on the clock. Tell me when the old unit is out.', action: 'Old unit is out', reply: 'Old unit is out', hour: 14, office: 'Old unit is off the roof' },
  { says: 'The curb is clear, and the new unit is on the hook.', action: 'New unit is set', reply: 'New unit is set', hour: 14.75, office: 'New unit is in place' },
  { says: 'Connect the duct and start it up.', action: 'It’s running', reply: 'It’s running', hour: 15.5, office: 'Unit is running' },
  { says: 'Good. One photo, and this job is closed.', action: 'Send the photo', reply: '', hour: 15.75, office: 'Ready to invoice' },
]

export const FINISHED = 'Got it. Hours, photo and unit are on the job. Nothing left to type.'
