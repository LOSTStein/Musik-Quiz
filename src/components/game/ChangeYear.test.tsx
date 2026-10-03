import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ChangeYear from './ChangeYear';

describe('ChangeYear', () => {
  // The library's automatic cleanup only reaches the first test file under bun
  afterEach(cleanup);

  it('submits a four-digit year as a number and clears the field', () => {
    const years: number[] = [];
    render(<ChangeYear onChange={(year) => years.push(year)} />);

    const input = screen.getByLabelText('Correct year') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '1979' } });
    fireEvent.click(screen.getByRole('button'));

    expect(years).toEqual([1979]);
    expect(input.value).toBe('');
  });

  it('keeps the button disabled until the year is complete, and drops non-digits', () => {
    const years: number[] = [];
    render(<ChangeYear onChange={(year) => years.push(year)} />);

    const input = screen.getByLabelText('Correct year') as HTMLInputElement;
    const button = screen.getByRole('button') as HTMLButtonElement;
    expect(button.disabled).toBe(true);

    fireEvent.change(input, { target: { value: '19a7' } });
    expect(input.value).toBe('197');
    expect(button.disabled).toBe(true);

    fireEvent.submit(input.closest('form')!); // Enter on an incomplete year
    expect(years).toEqual([]);
  });
});
