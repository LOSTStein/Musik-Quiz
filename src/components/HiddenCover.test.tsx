import { act, render, screen } from '@testing-library/react';
import HiddenCover from './HiddenCover';

describe('HiddenCover settle-to-static swap', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const props = { coverUrl: 'https://example.com/cover.jpg', onReveal: () => {} };

  it('keeps both faces during the flip and swaps to one plain cover after it', () => {
    const { rerender } = render(<HiddenCover revealed={false} {...props} />);
    expect(screen.getAllByRole('img')).toHaveLength(2); // hidden front + preloading back

    rerender(<HiddenCover revealed {...props} />);
    expect(screen.getAllByRole('img')).toHaveLength(2); // animation still running

    act(() => {
      jest.advanceTimersByTime(800); // transition (700ms) is over
    });
    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(1);
    expect(screen.getByAltText('Album Cover')).toBeTruthy();
  });

  it('renders the plain cover immediately when mounted already revealed', () => {
    render(<HiddenCover revealed {...props} />);
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByAltText('Album Cover')).toBeTruthy();
  });

  it('returns to the flip card when un-revealed', () => {
    const { rerender } = render(<HiddenCover revealed {...props} />);
    rerender(<HiddenCover revealed={false} {...props} />);
    expect(screen.getAllByRole('img')).toHaveLength(2);
    expect(screen.getByAltText('Hidden Album Cover')).toBeTruthy();
  });
});
