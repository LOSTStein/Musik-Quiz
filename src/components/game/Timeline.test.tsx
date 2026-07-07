import { fireEvent, render, screen } from '@testing-library/react';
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

describe('blank card dragging', () => {
  // jsdom has no PointerEvent — build a plain Event and attach the pointer
  // fields the drag logic reads
  const firePointer = (target: Element | Window, type: string, props: Record<string, unknown>) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, props);
    fireEvent(target, event);
  };

  it('dispatches the slot under the pointer and stops on release', () => {
    const onMoveTo = jest.fn();
    render(
      <Timeline
        team={teamWith([{ track: null, year: 1975, kind: 'anchor' }])}
        isActive
        side="left"
        blankAt={1}
        onMove={() => {}}
        onMoveTo={onMoveTo}
      />
    );

    const handle = screen.getByTitle('Drag to move');
    firePointer(handle, 'pointerdown', { pointerId: 1, isPrimary: true, button: 0, clientY: 200 });

    // jsdom has no layout, so the pitch falls back to 54px — one slot down
    firePointer(window, 'pointermove', { pointerId: 1, clientY: 260 });
    expect(onMoveTo).toHaveBeenCalledWith(0);

    // A second finger is ignored
    firePointer(window, 'pointermove', { pointerId: 2, clientY: 100 });
    expect(onMoveTo).toHaveBeenCalledTimes(1);

    // After release, further moves dispatch nothing
    firePointer(window, 'pointerup', { pointerId: 1 });
    firePointer(window, 'pointermove', { pointerId: 1, clientY: 100 });
    expect(onMoveTo).toHaveBeenCalledTimes(1);
  });
});
