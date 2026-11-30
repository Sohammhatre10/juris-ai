/** Mock room check. Returns high so the quieter-spot banner is part of the record screen. */
export const NoiseService = {
  async check(): Promise<'ok' | 'high'> {
    return 'high';
  },
};
