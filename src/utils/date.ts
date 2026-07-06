// Spotify release dates are "YYYY", "YYYY-MM" or "YYYY-MM-DD". Read the year
// off the string: Date would parse them as UTC midnight, shifting year-only
// dates into the previous year for users west of UTC.
export const parseReleaseYearNumber = (dateString: string): number | null => {
  const match = /^(\d{4})/.exec(dateString ?? '');
  return match ? Number(match[1]) : null;
};

export const getReleaseYear = (dateString: string): string =>
  parseReleaseYearNumber(dateString)?.toString() ?? 'Unknown';

/** Formats YYYY-MM-DD as DD.MM.YYYY. */
export const formatReleaseDate = (dateString: string): string => {
  if (!dateString) return 'Unknown';

  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');

  return `${day}.${month}.${date.getFullYear()}`;
};
