import { render, screen } from '@testing-library/react';
import Timeline from './Timeline';
import { TeamState } from '../../game/gameReducer';

const teamWith = (timeline: TeamState['timeline']): TeamState => ({
  name: 'Team 1',
  coins: 2,
  timeline,
});

describe('Timeline header card count', () => {
  it('does not count the start anchor', () => {
    render(
      <Timeline
        team={teamWith([{ track: null, year: 1975, kind: 'anchor' }])}
        isActive={false}
        side="left"
      />
    );
    expect(screen.getByText(/0\/10/)).toBeTruthy();
  });

  it('counts a bought bonus card toward the ten', () => {
    render(
      <Timeline
        team={teamWith([
          { track: null, year: 1975, kind: 'anchor' },
          { track: null, year: 1990, kind: 'bonus' },
        ])}
        isActive={false}
        side="left"
      />
    );
    expect(screen.getByText(/1\/10/)).toBeTruthy();
    expect(screen.getByText('Bonus card')).toBeTruthy();
  });
});
