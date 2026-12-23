/** The Work and About pages, as data. Every number here was measured, not estimated. */

export interface Project {
  id: string
  title: string
  /** Which of the four strengths it shows. */
  shows: string
  text: string[]
  /** A picture of the demo that shows the same idea. */
  demo?: { id: 'plan' | 'field' | 'pay' | 'ask'; alt: string; link: string }
  chart?: 'errors' | 'range'
}

export const NOW: Project[] = [
  {
    id: 'erp',
    title: 'One system instead of spreadsheets',
    shows: 'System design, scaling',
    text: [
      'Scheduling, cash flow, billing, purchasing and HR ran on spreadsheets and reports put together by hand. I built a field-service ERP to replace them, on Frappe and ERPNext. The first version took 17 weeks. About 90 people use it now.',
      'The planning board, the calendar, the map and the capacity view all read one list of demand, so they can’t disagree. When someone books a day off, nobody can schedule them that day, from any page.',
    ],
    demo: { id: 'plan', alt: 'Jobs stacked as blocks under a glass ceiling. Two days poke through it, in red.', link: 'Try the planning demo' },
  },
  {
    id: 'mobile',
    title: 'The job, inside the messaging app',
    shows: 'Tool design',
    text: [
      'Technicians clock in and out, see their jobs and report progress inside the messaging app they already use, instead of on a separate page. One tap tells the office that a job is ready to invoice.',
      'A new job used to take two and a half hours to reach its crew. Now it takes about five minutes.',
    ],
    demo: { id: 'field', alt: 'A crane sets a new unit on the roof of a brick school.', link: 'Try the rooftop demo' },
  },
  {
    id: 'purchasing',
    title: 'From purchase order to payment',
    shows: 'Standardizing workflows',
    text: [
      'Orders, receipts, bills and payments run in the ERP, and QuickBooks Online mirrors them. Nobody types the same number twice.',
      'I also moved the company’s books into a new QuickBooks Online company and imported the data.',
    ],
    demo: { id: 'pay', alt: 'An order for 12 boxes, a receipt for 10 and a bill for 12, standing on a mirror.', link: 'Try the purchasing demo' },
  },
  {
    id: 'assistant',
    title: 'An assistant that won’t make things up',
    shows: 'Tool design',
    text: [
      'Centaurus answers questions from the company’s records, in plain words. It can read them and never change them. I wrote 31 cases that try to trick it into changing or leaking data. All 31 were blocked.',
      'In testing it once made up a job’s address without looking anything up. Now it has to look first, or say it doesn’t know. It has also described more than 30,000 jobsite photos.',
    ],
    demo: { id: 'ask', alt: 'Hundreds of record cards in curved rows at night. The ones that know the answer glow.', link: 'Ask it something' },
  },
  {
    id: 'cash',
    title: 'A cash forecast, tested before anyone trusted it',
    shows: 'Tool design, scaling',
    text: [
      'It looks 13 weeks ahead. Before it went live I ran it against 90 jobs that had already been paid, to see how wrong it would have been.',
      'My clever version, which learned how each customer pays, was off by 34 days. Plain payment terms were off by 26. I deleted the clever version.',
    ],
    chart: 'errors',
  },
  {
    id: 'hours',
    title: 'How many hours will it take?',
    shows: 'Tool design',
    text: [
      'An estimator for labor, built on 1,355 past quotes. It finds the jobs most like the new one and gives a range, because one confident number would be a lie.',
      'Tested on finished jobs, 79 out of 100 landed inside the range.',
    ],
    chart: 'range',
  },
]

export interface Tool {
  title: string
  text: string
}

export const TOOLS: Tool[] = [
  {
    title: 'A buy board for materials',
    text: 'It reads what was sold and when each job starts, so it can say what to order before anyone writes a purchase order.',
  },
  {
    title: 'A schedule on a map',
    text: 'Crews, places and hours in one picture. That used to take a board, an online map and a lot of email.',
  },
  {
    title: 'A reader for an old terminal',
    text: 'Shipping data sat in a 15-year-old terminal with no export, and people retyped it every day. Now a program reads the screen for them.',
  },
  {
    title: 'An inventory aging report',
    text: 'It shows which stock has stopped moving, and it makes itself every month.',
  },
]

export interface Job {
  title: string
  /** The industry, in general words. */
  field: string
  place?: string
  when: string
  /** One line, for the home page. */
  did: string
  /** The longer story, for the Work page. The current job has its projects there. */
  more?: string[]
}

export const JOBS: Job[] = [
  {
    title: 'Director of Operations and Business Systems',
    field: 'Construction',
    when: 'Since 2026',
    did: 'I run operations, and build the ERP, the mobile app and the forecasts they run on.',
  },
  {
    title: 'Production Planning Engineer',
    field: 'Aerospace',
    place: 'Los Angeles',
    when: 'From 2025',
    did: 'I led the move to a new ERP, wrote extensions for it, and automated purchase orders.',
    more: [
      'Led the move from Microsoft Dynamics AX to Business Central, with more than 900 part numbers and parts lists up to five levels deep. Trained the sales team on it.',
      'Wrote extensions for Business Central, such as one that splits a production order in two, and reconciled about 21,000 lines of inventory, bin by bin.',
      'Automated purchase orders, with a planner approving each one. Stockouts fell by 24%, and 12 hours of weekly review went away.',
      'Built the first Centaurus, which drafted quotes from customers’ emails. A person approved every quote.',
    ],
  },
  {
    title: 'Production Planning Engineer, Process Improvement Lead',
    field: 'Automotive',
    place: 'Aguascalientes, Mexico',
    when: '2023 to 2024',
    did: 'I planned production for a floor of more than 100 people, and gave planning and routing one standard.',
    more: ['Planned production and coordinated more than 100 people on the floor. Scheduling errors fell by about 30% and inventory by about 18%.'],
  },
  {
    title: 'Demand Planning and Supply Chain Analyst',
    field: 'Food',
    place: 'Istanbul',
    when: '2023',
    did: 'I forecast demand and coordinated orders between plants, warehouses and distribution.',
    more: ['Forecast demand, promotions included, and coordinated orders between plants, warehouses and distribution.'],
  },
]

export const STUDIES: Job = {
  title: 'Management Engineering',
  field: 'Istanbul Technical University',
  place: 'with an exchange in Barcelona',
  when: '2017 to 2022',
  did: 'Processes, constraints and flow: the part of engineering that’s about how work gets done.',
}

export interface Stop {
  place: string
  what: string[]
}

export const ROUTE: Stop[] = [
  { place: 'Istanbul', what: ['Management Engineering at Istanbul Technical University, 2017 to 2022.', 'Then demand planning in the food industry.'] },
  { place: 'Barcelona', what: ['An exchange at UPC, the Polytechnic University of Catalonia.'] },
  { place: 'Aguascalientes', what: ['Production planning for the automotive industry in Mexico, in Spanish.'] },
  { place: 'Kardzhali', what: ['Two months of training at an automotive plant in Bulgaria.'] },
  { place: 'Los Angeles', what: ['Planning and systems for the aerospace industry.'] },
]

/** What I work with, on the About page. */
export const SKILLS = [
  {
    title: 'Systems',
    text: 'ERPNext and Frappe, Dynamics 365 Business Central and Dynamics AX. ERP migrations, data models, multi-level parts lists, MRP, standard costing, permissions and audit trails.',
  },
  {
    title: 'Tools',
    text: 'Python, SQL, DuckDB, React, TypeScript and Power BI. Data pipelines, planning boards, messaging bots, browser and desktop automation, AI with guardrails, and models that run on your own machines.',
  },
  {
    title: 'Operations',
    text: 'Production planning, capacity, demand forecasting, field-service scheduling, purchasing and inventory. Lean methods (5S, Kaizen, Kanban), Six Sigma, and starting at the constraint.',
  },
]

export const HABITS = [
  { title: 'Start where the delay is made', text: 'Every system I build begins at the bottleneck. I fix that, then automate what’s left.' },
  { title: 'Let AI draft and people decide', text: 'You can always see who changed what, when, and why it was suggested.' },
  { title: 'Measure it, then keep it or delete it', text: 'If the simple version wins, the clever one goes. It has happened.' },
]
