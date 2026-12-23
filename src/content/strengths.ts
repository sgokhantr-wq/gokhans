/** What I do well: the words for the front of the home page and for the picture that goes with them. */
export interface Strength {
  id: 'system' | 'tools' | 'workflow' | 'growth'
  name: string
  /** One line for the panel under the headline. */
  short: string
  /** How I go about it. */
  text: string
  /** What came of it. */
  proof: { big: string; text: string }
  also: string
  uses: string
  /** Labels in the picture, in the order of the spots in strengths/formations.ts. */
  labels: string[]
}

export const PROBLEM = {
  id: 'mess',
  title: 'Companies outgrow the way they work',
  text: [
    'Orders sit in email, the plan in a spreadsheet, hours on paper, and the rest in someone’s head. That’s fine while everyone fits in one room. Then the company grows, and people spend their days looking for things.',
    'That’s when I’m useful. Four things I do well:',
  ],
  labels: ['Email', 'Spreadsheets', 'Paper', 'Chat', 'Someone’s head'],
}

export const STRENGTHS: Strength[] = [
  {
    id: 'system',
    name: 'System design',
    short: 'One record every department shares.',
    text: 'Before I build anything, I work out who needs to know what, who enters it, and who may change it. The answer becomes one shared record, and every department stands on it.',
    proof: {
      big: '17 weeks',
      text: 'from spreadsheets to the first version of an ERP for scheduling, cash flow, billing, purchasing and HR. I designed it and built it. About 90 people use it now.',
    },
    also: 'Before that I led an aerospace manufacturer’s move to a new ERP, with more than 900 part numbers and parts lists up to five levels deep.',
    uses: 'ERPNext and Frappe, Dynamics 365 Business Central, Dynamics AX, data models, permissions, migrations',
    labels: ['Planning', 'Field', 'Purchasing', 'Billing', 'One shared record'],
  },
  {
    id: 'tools',
    name: 'Tool design',
    short: 'Tools that beat the workaround.',
    text: 'People use a tool when it’s quicker than their workaround. So I put it where they already are, and cut it down to the few taps they need.',
    proof: {
      big: '5 minutes',
      text: 'for a new job to reach its crew. It used to take two and a half hours. Technicians clock in, see the job and report back inside the messaging app they already use.',
    },
    also: 'I’ve also built planning boards, a cash forecast, a labor estimator, and an assistant that answers from the company’s own records.',
    uses: 'Python, SQL, React and TypeScript, Power BI, messaging bots, AI with guardrails',
    labels: ['For the crew', 'For the office', 'Clock in'],
  },
  {
    id: 'workflow',
    name: 'Standardizing workflows',
    short: 'One good way, built into the tool.',
    text: 'When five people do the same job five ways, software only speeds up the mess. I find the way that works best, turn it into steps, and build the steps into the tool, so the right way is also the easy way.',
    proof: {
      big: 'About 30% fewer',
      text: 'scheduling errors at an automotive supplier in Mexico, once planning and routing followed one standard.',
    },
    also: 'Today, orders, receipts, bills and payments follow one path through the ERP, and QuickBooks Online mirrors them. Nobody types the same number twice.',
    uses: 'lean methods (5S, Kaizen, Kanban), Six Sigma, routings, approvals, audit trails',
    labels: ['Order', 'Receipt', 'Bill', 'Payment'],
  },
  {
    id: 'growth',
    name: 'Scaling companies',
    short: 'More work, without more chasing.',
    text: 'Growth should add work, not chasing. Once a pattern holds, the next crew or the next hundred jobs fit into it. Then I go and find the next bottleneck.',
    proof: {
      big: '24% fewer',
      text: 'stockouts, and 12 hours of weekly review gone, after purchase orders began to draft themselves. A planner still approves each one.',
    },
    also: 'The planning board, the calendar, the map and the capacity view now read one list of demand, so they agree however many jobs are on it.',
    uses: 'capacity planning, demand forecasting, MRP, inventory policy, cash forecasting',
    labels: ['The same floor plan, every time'],
  },
]
