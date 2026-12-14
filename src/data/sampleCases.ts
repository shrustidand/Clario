import type { EmployeeContext, FeedbackEntry } from '../types/feedback.ts';

export interface SampleCase {
  id: string;
  label: string;
  subtitle: string;
  highlights: string[];
  context: EmployeeContext;
  entries: FeedbackEntry[];
}

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: 'bengaluru-eng-mgr',
    label: 'Case 1: Engineering Manager',
    subtitle: 'Bengaluru SaaS · 650 Employees · 9 Raters',
    highlights: [
      'Indian-English hedged upward feedback',
      'Recency bias & vague trait labels',
      'IIT / Tier-3, age, email & CTC PII',
      'Self vs. Direct Report blind spot',
    ],
    context: {
      employeeName: 'Rohan Deshmukh',
      employeeId: 'EMP-2041',
      roleTitle: 'Engineering Manager — Platform & Core APIs',
      department: 'Product Engineering',
      companyContext: 'CloudScale Technologies (Bengaluru SaaS, 650 employees)',
      reviewCycle: 'H2 FY 2025-26 Developmental 360',
    },
    entries: [
      {
        id: 'em-1',
        raterName: 'Rohan Deshmukh',
        raterId: 'EMP-2041',
        raterGroup: 'Self',
        rating: 5,
        comment:
          'Over the last two quarters I led the payment-gateway re-architecture with 99.97% uptime while mentoring 11 engineers. I believe I delegate architecture ownership well and give timely sprint feedback. Feel free to reach me at rohan.deshmukh@cloudscale.in for any architecture artifacts.',
      },
      {
        id: 'em-2',
        raterName: 'Ananya Iyer',
        raterId: 'EMP-1012',
        raterGroup: 'Manager',
        rating: 3,
        comment:
          'Rohan is deeply reliable on system architecture and brings strong IIT Roorkee analytical rigor, especially compared to some Tier-3 grads on the floor. However, he is not aggressive enough in leadership meetings and comes across too soft when Product pushes late scope creep. Also, last week’s Friday checkout outage really overshadowed the half-year—at age 36 and ₹48 LPA CTC, I expect sharper executive presence during executive escalations.',
      },
      {
        id: 'em-3',
        raterName: 'Karthik Nair',
        raterId: 'EMP-1408',
        raterGroup: 'Peer',
        rating: 4,
        comment:
          'Working with Rohan on API contracts is smooth because he documents edge cases thoroughly and never plays blame games during cross-team triage. One area to strengthen: in weekly roadmap reviews he hesitates to push back on unrealistic launch dates until two days before freeze.',
      },
      {
        id: 'em-4',
        raterName: 'Shruti Menon',
        raterId: 'EMP-1532',
        raterGroup: 'Peer',
        rating: 4,
        comment:
          'Rohan’s technical depth saved our billing migration twice this quarter. He is generous with code-review guidance across squads, though he sometimes absorbs tactical tickets himself instead of letting his senior engineers represent Platform in cross-functional forums.',
      },
      {
        id: 'em-5',
        raterName: 'Deepak Verma',
        raterId: 'EMP-1690',
        raterGroup: 'Peer',
        rating: 3,
        comment:
          'Honestly the Q4 checkout incident last Thursday left a big impression on our stakeholder call—it felt like Rohan froze while updating leadership. Earlier in the cycle his delivery was steady, so better incident-comms framing would help.',
      },
      {
        id: 'em-6',
        raterName: 'Pradeep Kumar',
        raterId: 'EMP-2811',
        raterGroup: 'Direct Report',
        rating: 3,
        comment:
          'Rohan sir is very knowledgeable and technically sharp, though sometimes PR reviews and architecture sign-offs happen quite last minute on Friday evenings which makes releases stressful for the junior devs. Also if sir could share priorities earlier in the sprint it would help us plan better.',
      },
      {
        id: 'em-7',
        raterName: 'Sneha Kulkarni',
        raterId: 'EMP-2904',
        raterGroup: 'Direct Report',
        rating: 3,
        comment:
          'Sir is genuinely supportive whenever we get stuck on complex debugging and never raises his voice even during P1 calls (he even shared his personal number +91 98450 22190 for weekend on-call backup). That said, our 1:1s often turn into status updates, and it would be slightly helpful if he gave clearer career-growth feedback before appraisal season.',
      },
      {
        id: 'em-8',
        raterName: 'Arjun Mehta',
        raterId: 'EMP-3019',
        raterGroup: 'Direct Report',
        rating: 2,
        comment:
          'We learn a lot from Rohan sir’s design walkthroughs, no doubt. Maybe a small suggestion—when requirements change mid-sprint, sir tends to jump in and rewrite our PRs himself at night rather than delegating the fix with clear acceptance criteria, which leaves us unsure about our ownership.',
      },
      {
        id: 'em-9',
        raterName: 'Tanvi Joshi',
        raterId: 'EMP-3102',
        raterGroup: 'Direct Report',
        rating: 3,
        comment:
          'He protects the team from noisy escalations and explains architectural trade-offs patiently. I just wish design approvals didn’t queue up with him as a single bottleneck—having two tech leads empowered to approve routine PRs would cut our wait time in half.',
      },
    ],
  },
  {
    id: 'pune-sales-lead',
    label: 'Case 2: Regional Sales Lead',
    subtitle: 'Pune/Mumbai Manufacturing-Tech · 1,200 Employees · 7 Raters',
    highlights: [
      'Peer group n=2 triggers k-anonymity rollup',
      'POSH / workplace hostility quarantine alert',
      'Maternity leave, thyroid, gender & CTC PII',
      'Single-rater peer outlier detected',
    ],
    context: {
      employeeName: 'Meera Kulkarni',
      employeeId: 'EMP-1189',
      roleTitle: 'Regional Sales Lead — West Zone',
      department: 'Enterprise Commercial & Field Sales',
      companyContext: 'InduTech Automation Systems (Pune/Mumbai Manufacturing-Tech, 1,200 employees)',
      reviewCycle: 'H2 FY 2025-26 Developmental 360',
    },
    entries: [
      {
        id: 'sl-1',
        raterName: 'Meera Kulkarni',
        raterId: 'EMP-1189',
        raterGroup: 'Self',
        rating: 4,
        comment:
          'Closed 108% of West Zone renewal targets and onboarded four Tier-A automotive OEM accounts in Pune and Aurangabad. I want to strengthen my CRM forecasting rhythm and collaborate earlier with Supply Chain on custom-tooling lead times. Contact: meera.k@indutech.co.in.',
      },
      {
        id: 'sl-2',
        raterName: 'Rajeshwari Deshpande',
        raterId: 'EMP-0402',
        raterGroup: 'Manager',
        rating: 4,
        comment:
          'Meera is one of our strongest relationship builders with industrial buyers and coaches junior reps patiently on discovery calls. Since returning from her 6-month maternity leave and recent thyroid treatment, she has stabilized key accounts remarkably well. At age 34 and a ₹36 LPA package, her next step is moving from deal-by-deal heroics to disciplined weekly CRM pipeline hygiene so Operations gets 6-week visibility.',
      },
      {
        id: 'sl-3',
        raterName: 'Gaurav Sharma',
        raterId: 'EMP-0918',
        raterGroup: 'Peer',
        rating: 1,
        comment:
          'Completely uncooperative and overly emotional during our Q3 allocation call—classic IIM Indore attitude where she thinks West Zone deserves priority over North. Honestly she cannot be trusted to collaborate across regions and slows down every cross-functional sign-off.',
      },
      {
        id: 'sl-4',
        raterName: 'Nikhil Rao',
        raterId: 'EMP-1044',
        raterGroup: 'Peer',
        rating: 4,
        comment:
          'Meera brings crisp technical context from OEM factory visits and shares customer objection notes openly with pre-sales. Her quote revisions occasionally arrive close to month-end cutoff, so syncing 5 days earlier with Solutions Engineering would reduce rework.',
      },
      {
        id: 'sl-5',
        raterName: 'Pooja Sawant',
        raterId: 'EMP-2209',
        raterGroup: 'Direct Report',
        rating: 5,
        comment:
          'Meera ma’am is very encouraging on client pitches and gives structured call debriefs that helped me close my first ₹1.2 Cr renewal. However, I need to flag an urgent safety issue: during our Pune dealer summit dinner, senior account director Vikram repeatedly made unwelcome personal remarks about junior female reps’ attire and stood uncomfortably close despite being asked to stop—when I mentioned it informally, the issue was brushed aside as "client-entertainment culture".',
      },
      {
        id: 'sl-6',
        raterName: 'Amit Patil',
        raterId: 'EMP-2314',
        raterGroup: 'Direct Report',
        rating: 4,
        comment:
          'Ma’am is sharp on negotiation strategy and always backs the field team in front of procurement heads. Sometimes her CRM review comments come on Sunday night before Monday pipeline calls—having a fixed Thursday pipeline checkpoint would help us prep cleaner forecasts.',
      },
      {
        id: 'sl-7',
        raterName: 'Nandini Gokhale',
        raterId: 'EMP-2450',
        raterGroup: 'Direct Report',
        rating: 4,
        comment:
          'Meera ma’am takes real interest in our territory planning and connects us with senior application engineers when deals stall. If she delegates routine distributor follow-ups instead of jumping into every pricing email herself, she would have more bandwidth for strategic enterprise accounts.',
      },
    ],
  },
];
