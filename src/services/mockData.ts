import type { FollowUp } from './types';

export const FOLLOW_UPS: FollowUp[] = [
  { id: 'who', prompt: "What is the other party's name?" },
  { id: 'paid', prompt: 'When did this happen or when was payment made?' },
  { id: 'notice', prompt: 'Do you have any written notice or documents?' },
];
