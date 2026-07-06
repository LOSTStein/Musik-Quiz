import { formatMs } from './time';

describe('formatMs', () => {
  it.each([
    [0, '0:00'],
    [999, '0:00'],
    [1000, '0:01'],
    [59_900, '0:59'],
    [60_000, '1:00'],
    [73_500, '1:13'],
    [600_000, '10:00'],
    [3_600_000, '60:00'],
  ])('formats %i ms as %s', (ms, expected) => {
    expect(formatMs(ms)).toBe(expected);
  });

  it('clamps negative values to 0:00', () => {
    expect(formatMs(-5000)).toBe('0:00');
  });
});
