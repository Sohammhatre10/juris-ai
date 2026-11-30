import { BASE_TRANSCRIPT, CONFIDENCE_FLAGS } from './mockData';

export interface TranscriptChunk {
  text: string;
  flags: string[];
  done: boolean;
}

const WORDS = BASE_TRANSCRIPT.split(' ');

/** Mock stand-in for Wispr Flow. Words stream in order. Nothing is guessed. */
export const TranscriptionService = {
  script(): string[] {
    return WORDS;
  },
  flags(): string[] {
    return CONFIDENCE_FLAGS;
  },
  fullText(): string {
    return BASE_TRANSCRIPT;
  },
  /** Index after which the mock pauses so the silence prompt can show. */
  silenceAfterWord(): number {
    return 8;
  },
};

export function wordIsFlagged(word: string, flags: string[]): boolean {
  const bare = word.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
  return flags.some((flag) => flag.toLowerCase() === bare);
}
