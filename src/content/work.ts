/** The Work and About pages, as data. Every number here was measured, not estimated. */

export interface Project {
  id: string
  title: string
  text: string[]
  /** A picture of the demo on the home page that shows the same idea. */
  demo?: { id: 'plan' | 'field' | 'pay' | 'ask'; alt: string; link: string }
  chart?: 'errors' | 'range'
}

export const NOW: Project[] = [
  {
    id: 'erp',
    title: 'One system instead of spreadsheets',
    text: [
      'Scheduling, cash flow, billing, purchasing and HR ran on spreadsheets and reports put together by hand. I built a field-service ERP to replace them, on Frappe and ERPNext. The first version took 17 weeks. About 90 people use it now.',
      'The planning board, the calendar, the map and the capacity view all read one list of demand, so they can’t disagree. When someone books a day off, nobody can schedule them that day, from any page.',
    ],
    demo: { id: 'plan', alt: 'Jobs stacked as blocks under a glass ceiling. Two days poke through it, in red.', link: 'Try the planning demo' },
  },
  {
    id: 'mobile',
    title: 'The job, inside the messaging app',
    text: [
      'Technicians clock in and out, see their jobs and report progress inside the messaging app they already use, instead of on a separate page. One tap tells the office that a job is ready to invoice.',
      'A new job used to take two and a half hours to reach its crew. Now it takes about five minutes.',
    ],
    demo: { id: 'field', alt: 'A crane sets a new air conditioner on the roof of a brick school.', link: 'Try the rooftop demo' },
  },
  {
    id: 'purchasing',
    title: 'From purchase order to payment',
    text: [
      'Orders, receipts, bills and payments run in the ERP, and QuickBooks Online mirrors them. Nobody types the same number twice.',
      'I also moved the company’s books into a new QuickBooks Online company and imported the data.',
    ],
    demo: { id: 'pay', alt: 'An order for 12 boxes, a receipt for 10 and a bill for 12, standing on a mirror.', link: 'Try the purchasing demo' },
  },
  {
    id: 'assistant',
    title: 'An assistant that won’t make things up',
    text: [
      'Centaurus answers questions from the company’s records, in plain words. It can read them and never change them. I wrote 31 cases that try to trick it into changing or leaking data. All 31 were blocked.',
      'In testing it once made up a job’s address without looking anything up. Now it has to look first, or say it doesn’t know. It has also described more than 30,000 jobsite photos.',
    ],
    demo: { id: 'ask', alt: 'Hundreds of record cards in curved rows at night. The ones that know the answer glow.', link: 'Ask it something' },
  },
  {
    id: 'cash',
    title: 'A cash forecast, tested before anyone trusted it',
    text: [
      'It looks 13 weeks ahead. Before it went live I ran it against 90 jobs that had already been paid, to see how wrong it would have been.',
      'My clever version, which learned how each customer pays, was off by 34 days. Plain payment terms were off by 26. I deleted the clever version.',
    ],
    chart: 'errors',
  },
  {
    id: 'hours',
    title: 'How many hours will it take?',
    text: [
      'An estimator for labor, built on 1,355 past quotes. It finds the jobs most like the new one and gives a range, because one confident number would be a lie.',
      'Tested on finished jobs, 79 out of 100 landed inside the range.',
    ],
    chart: 'range',
  },
]

export interface Post {
  from: string
  company: string
  place: string
  made: string
  text: string[]
}

export const BEFORE: Post[] = [
  {
    from: '2025',
    company: 'Air Electro',
    place: 'Los Angeles',
    made: 'Aerospace connectors',
    text: [
      'Led the move from Microsoft Dynamics AX to Business Central, with more than 900 part numbers and parts lists up to five levels deep. Trained the sales team on it.',
      'Wrote extensions for Business Central, such as one that splits a production order in two, and reconciled about 21,000 lines of inventory, bin by bin.',
      'Automated purchase orders, with a planner approving each one. Stockouts fell by 24%, and 12 hours of weekly review went away.',
      'Built the first Centaurus, which drafted quotes from customers’ emails. A person approved every quote.',
    ],
  },
  {
    from: '2023',
    company: 'Teklas',
    place: 'Aguascalientes, Mexico',
    made: 'Rubber car parts',
    text: ['Planned production at a tier 1 supplier and coordinated more than 100 people on the floor. Scheduling errors fell by about 30% and inventory by about 18%.'],
  },
  {
    from: '2023',
    company: 'Mondelēz',
    place: 'Istanbul',
    made: 'Snacks',
    text: ['Forecast demand, promotions included, and coordinated orders between plants, warehouses and distribution.'],
  },
]

export interface Stop {
  place: string
  what: string[]
}

export const ROUTE: Stop[] = [
  { place: 'Istanbul', what: ['Management Engineering at Istanbul Technical University, 2017 to 2022.', 'Demand planning at Mondelēz.'] },
  { place: 'Barcelona', what: ['An exchange at UPC, the Polytechnic University of Catalonia.'] },
  { place: 'Aguascalientes', what: ['Production planning at Teklas in Mexico, in Spanish.'] },
  { place: 'Kardzhali', what: ['Two months of training at Teklas in Bulgaria, on how rubber car parts are made.'] },
  { place: 'Los Angeles', what: ['Planning and systems for aerospace connectors at Air Electro.'] },
]

export const HABITS = [
  { title: 'Start where the delay is made', text: 'Every system I build begins at the bottleneck. I fix that, then automate what’s left.' },
  { title: 'Let AI draft and people decide', text: 'You can always see who changed what, when, and why it was suggested.' },
  { title: 'Measure it, then keep it or delete it', text: 'If the simple version wins, the clever one goes. It has happened.' },
]
