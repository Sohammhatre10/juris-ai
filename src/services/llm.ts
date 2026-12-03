import { FOLLOW_UPS } from './mockData';
import type { FollowUp } from './types';

export interface Answer {
  id: string;
  prompt: string;
  text: string;
}

export const LlmService = {
  questions(): FollowUp[] {
    return FOLLOW_UPS;
  },
};
