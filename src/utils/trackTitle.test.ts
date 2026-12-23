import { earliestMatchingYear, normalizeTitle, VersionCandidate } from './trackTitle';
import { Track } from '../types/spotify';

describe('normalizeTitle', () => {
  it('lowercases and collapses whitespace', () => {
    expect(normalizeTitle('  Bohemian   Rhapsody ')).toBe('bohemian rhapsody');
  });

  it.each([
    'Song - 2011 Remaster',
    'Song - Remastered 2011',
    'Song - Remastered',
    'Song - Remaster',
    'Song - 2003 Remastered Version',
    'Song (2011 Remaster)',
    'Song (Remastered)',
    'Song (Remastered 2003)',
    'Song [Remastered]',
    'Song - Mono / Remastered',
    'Song (Stereo / Remastered 1987)',
    'Song – 2014 Remaster', // en dash
  ])('strips the remaster suffix from %j', (name) => {
    expect(normalizeTitle(name)).toBe('song');
  });

  it('strips stacked suffixes', () => {
    expect(normalizeTitle('Song - Remastered 2011 - Remaster')).toBe('song');
    expect(normalizeTitle('Song (Remastered) - 2009 Remaster')).toBe('song');
  });

  it.each([
    ['Song (Live)', 'song (live)'],
    ['Song - Live', 'song - live'],
    ['Song (Acoustic)', 'song (acoustic)'],
    ['Song - Club Remix', 'song - club remix'],
  ])('keeps distinct-recording variants: %j', (name, expected) => {
    expect(normalizeTitle(name)).toBe(expected);
  });

  it.each([
    'Song - Radio Edit',
    'Song (Radio Edit)',
    'Song - Single Version',
    'Song - Album Version',
    'Song - Mono Version',
    'Song (feat. Someone)',
    'Song [ft. Someone] - Radio Edit',
    'Song (feat. Someone) - 2011 Remaster',
  ])('strips cut and featuring suffixes from %j', (name) => {
    expect(normalizeTitle(name)).toBe('song');
  });

  it('keeps a title that only looks like a suffix', () => {
    expect(normalizeTitle('Radio Edit')).toBe('radio edit');
  });

  it('does not strip "remaster" mid-title', () => {
    expect(normalizeTitle('Remastered Love')).toBe('remastered love');
  });
});

describe('earliestMatchingYear', () => {
  const track = (name: string, artistName = 'Queen'): Track => ({
    id: 'x',
    name,
    uri: 'spotify:track:x',
    duration_ms: 200_000,
    preview_url: null,
    artists: [{ name: artistName }],
    album: { name: 'Album', images: [], release_date: '2011-01-01' },
  });

  const candidate = (
    name: string,
    releaseDate: string,
    artistName = 'Queen'
  ): VersionCandidate => ({
    name,
    artists: [{ name: artistName }],
    album: { release_date: releaseDate },
  });

  it('returns the oldest matching year', () => {
    const result = earliestMatchingYear(track('Bohemian Rhapsody - Remastered 2011'), [
      candidate('Bohemian Rhapsody - Remastered 2011', '2011-01-01'),
      candidate('Bohemian Rhapsody', '1975-10-31'),
      candidate('Bohemian Rhapsody (Remastered)', '1994'),
    ]);
    expect(result).toBe(1975);
  });

  it('ignores candidates with a different normalized title', () => {
    const result = earliestMatchingYear(track('Bohemian Rhapsody'), [
      candidate('Bohemian Rhapsody (Live)', '1979'),
      candidate('Bohemian Rhapsody - Club Remix', '1975'),
    ]);
    expect(result).toBeNull();
  });

  it('ignores candidates without a shared artist (cover versions)', () => {
    const result = earliestMatchingYear(track('Bohemian Rhapsody'), [
      candidate('Bohemian Rhapsody', '1992', 'Some Cover Band'),
    ]);
    expect(result).toBeNull();
  });

  it('matches artists case-insensitively and via any shared artist', () => {
    const result = earliestMatchingYear(track('Under Pressure'), [
      {
        name: 'Under Pressure',
        artists: [{ name: 'QUEEN' }, { name: 'David Bowie' }],
        album: { release_date: '1981' },
      },
    ]);
    expect(result).toBe(1981);
  });

  it('drops garbage and implausible release dates', () => {
    const result = earliestMatchingYear(track('Song'), [
      candidate('Song', ''),
      candidate('Song', 'not-a-date'),
      candidate('Song', '0000'),
      candidate('Song', '1899'),
      candidate('Song', `${new Date().getFullYear() + 2}`),
    ]);
    expect(result).toBeNull();
  });

  it('accepts year-only release dates', () => {
    expect(earliestMatchingYear(track('Song'), [candidate('Song', '1969')])).toBe(1969);
  });
});
