import { CaseRecord, FollowUp, LawyerProfile, Report } from './types';

export const CLIENT_NAME = 'Ramesh';

export const BASE_TRANSCRIPT =
  'Mere landlord ne March se security deposit nahi lautaya. Deposit 50000 rupaye tha. Main Andheri West mein rehta hoon. Rent agreement mere paas hai.';

export const CONFIDENCE_FLAGS = ['Andheri'];

export const LAWYERS: LawyerProfile[] = [
  {
    id: 'meera',
    name: 'Meera Kulkarni',
    rating: 4.9,
    years: 12,
    languages: ['Hindi', 'English', 'Marathi'],
    areas: ['Tenancy'],
    initials: 'MK',
  },
  {
    id: 'arjun',
    name: 'Arjun Mehta',
    rating: 4.7,
    years: 8,
    languages: ['Hindi', 'English'],
    areas: ['Tenancy', 'Property'],
    initials: 'AM',
  },
];

export const FOLLOW_UPS: FollowUp[] = [
  { id: 'who', prompt: "What is your landlord's name?" },
  { id: 'paid', prompt: 'When did you pay the deposit?' },
  { id: 'notice', prompt: 'Did you get anything in writing?' },
];

function report(input: Omit<Report, 'summary'> & { summary: [string, string, string] }): Report {
  return input;
}

export const BASE_REPORT: Report = report({
  summary: [
    'Ramesh says his landlord has not returned the security deposit since March.',
    'He says the deposit was 50000 rupaye and that he has the rent agreement.',
    'He says he lives in Andheri West. The landlord’s name was not said.',
  ],
  timeline: [{ when: 'March', event: 'Security deposit not returned since March.', certainty: 'stated' }],
  parties: [
    { role: 'client', name: 'Ramesh' },
    { role: 'landlord', name: 'unclear' },
  ],
  amounts: [{ value: '50000 rupaye', context: 'security deposit' }],
  documents: [{ name: 'rent agreement' }],
  category: 'Tenancy',
  urgency: 'high',
  emotionalTone: 'anxious',
  missingInfo: ["The landlord's name was not stated.", 'The date the deposit was paid was not stated.', 'No written notice was mentioned.'],
  suggestedQuestions: ["What is the landlord's name?", 'When was the deposit paid?', 'Was there a written notice?'],
  originalTranscript: BASE_TRANSCRIPT,
  englishTranscript:
    'My landlord has not returned the security deposit since March. The deposit was 50000 rupaye. I live in Andheri West. I have the rent agreement.',
  confidenceFlags: CONFIDENCE_FLAGS,
});

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3600 * 1000).toISOString();

export const LAWYER_CASES: CaseRecord[] = [
  {
    id: 'c1',
    clientName: 'Ramesh Patil',
    status: 'sent',
    createdAt: hoursAgo(1),
    report: BASE_REPORT,
  },
  {
    id: 'c2',
    clientName: 'Asha Khan',
    status: 'in_progress',
    createdAt: hoursAgo(6),
    lawyerId: 'meera',
    report: report({
      summary: [
        'Asha drives for a delivery app in Pune and says last month’s pay was cut.',
        'She says she is still owed 12600 rupees for the week of 2 November.',
        'She names her team lead as Amit and says she has screenshots.',
      ],
      timeline: [{ when: '2 November', event: 'Unpaid week of trips.', certainty: 'stated' }],
      parties: [
        { role: 'client', name: 'Asha Khan' },
        { role: 'team lead', name: 'Amit' },
      ],
      amounts: [{ value: '12600 rupees', context: 'unpaid week' }],
      documents: [{ name: 'screenshots' }],
      category: 'Wages',
      urgency: 'medium',
      emotionalTone: 'calm',
      missingInfo: ['The delivery app’s name was not stated.'],
      suggestedQuestions: ['Which app was this?'],
      originalTranscript:
        'I drive for a delivery app in Pune. Last month they cut my pay. They still owe me 12600 rupees for the week of 2 November. My team lead is Amit. I have screenshots of the trips.',
      englishTranscript:
        'I drive for a delivery app in Pune. Last month they cut my pay. They still owe me 12600 rupees for the week of 2 November. My team lead is Amit. I have screenshots of the trips.',
      confidenceFlags: [],
    }),
  },
  {
    id: 'c3',
    clientName: 'Imran Qureshi',
    status: 'resolved',
    createdAt: hoursAgo(30),
    lawyerId: 'arjun',
    report: report({
      summary: [
        'Imran bought a fridge in Chennai last month for 28000 rupees.',
        'He names the shop as CoolHome in T Nagar and says the fridge is not cooling.',
        'He has the warranty card and wants a repair or a refund.',
      ],
      timeline: [{ when: 'last month', event: 'Bought a fridge in Chennai.', certainty: 'stated' }],
      parties: [
        { role: 'client', name: 'Imran Qureshi' },
        { role: 'shop', name: 'CoolHome' },
      ],
      amounts: [{ value: '28000 rupees', context: 'fridge price' }],
      documents: [{ name: 'warranty card' }],
      category: 'Purchase',
      urgency: 'low',
      emotionalTone: 'calm',
      missingInfo: [],
      suggestedQuestions: [],
      originalTranscript:
        'Naan last month Chennai-la oru fridge vanginen, 28000 rupees. Shop name is CoolHome, T Nagar. Fridge cool aagala. Warranty card irukku.',
      englishTranscript:
        'Last month I bought a fridge in Chennai for 28000 rupees. The shop name is CoolHome, T Nagar. The fridge is not cooling. I have the warranty card.',
      confidenceFlags: ['aagala'],
    }),
  },
  {
    id: 'c4',
    clientName: 'Lakshmi Iyer',
    status: 'sent',
    createdAt: hoursAgo(3),
    report: report({
      summary: [
        'Lakshmi works at a garment unit in Kolkata.',
        'She says her supervisor comments on her clothes and she feels scared.',
        'She has not shared his name and has not filed any paper.',
      ],
      timeline: [{ when: 'since July', event: 'She says this has happened many times since July.', certainty: 'stated' }],
      parties: [
        { role: 'client', name: 'Lakshmi Iyer' },
        { role: 'supervisor', name: 'unclear' },
      ],
      amounts: [],
      documents: [],
      category: 'Harassment',
      urgency: 'high',
      emotionalTone: 'distressed',
      missingInfo: ['The supervisor’s name was not shared.'],
      suggestedQuestions: ['Ask only what she is comfortable saying.'],
      originalTranscript:
        'I work at a garment unit in Kolkata. My supervisor comments on my clothes. It has happened many times since July. I feel scared. I am not ready to say his name.',
      englishTranscript:
        'I work at a garment unit in Kolkata. My supervisor comments on my clothes. It has happened many times since July. I feel scared. I am not ready to say his name.',
      confidenceFlags: [],
    }),
  },
  {
    id: 'c5',
    clientName: 'Fatima Sheikh',
    status: 'reviewing',
    createdAt: hoursAgo(12),
    report: report({
      summary: [
        'Fatima runs a kirana shop in Lucknow.',
        'She says Gupta Traders’ invoice on 10 October was 18450 rupees and the rice bags were short.',
        'She wants the bill corrected and says it can wait.',
      ],
      timeline: [{ when: '10 October', event: 'Invoice from Gupta Traders.', certainty: 'stated' }],
      parties: [
        { role: 'client', name: 'Fatima Sheikh' },
        { role: 'supplier', name: 'Gupta Traders' },
      ],
      amounts: [{ value: '18450 rupees', context: 'invoice' }],
      documents: [{ name: 'invoice' }],
      category: 'Agreement',
      urgency: 'low',
      emotionalTone: 'calm',
      missingInfo: ['How many bags were short was not stated.'],
      suggestedQuestions: ['How many bags were missing?'],
      originalTranscript:
        'I run a small kirana shop in Lucknow. Supplier Gupta Traders gave me goods on 10 October. Invoice was 18450 rupees. The rice bags were short. It can wait a few weeks.',
      englishTranscript:
        'I run a small kirana shop in Lucknow. Supplier Gupta Traders gave me goods on 10 October. The invoice was 18450 rupees. The rice bags were short. It can wait a few weeks.',
      confidenceFlags: [],
    }),
  },
];

export const CLIENT_HISTORY: CaseRecord[] = [
  {
    id: 'past-1',
    clientName: CLIENT_NAME,
    status: 'resolved',
    createdAt: hoursAgo(80),
    lawyerId: 'meera',
    report: {
      ...BASE_REPORT,
      summary: ['An earlier rent note was marked resolved.', 'The deposit amount was 20000 rupaye.', 'Nothing further was stated.'],
      category: 'Tenancy',
      urgency: 'low',
      originalTranscript: 'Purana deposit 20000 rupaye wapas mil gaya.',
      englishTranscript: 'The older deposit of 20000 rupaye was returned.',
      confidenceFlags: [],
      missingInfo: [],
      suggestedQuestions: [],
    },
  },
];
