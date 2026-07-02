export const getReleaseYear = (dateString: string): string => {
  if (!dateString) return 'Unknown';
  return new Date(dateString).getFullYear().toString();
};

/** Formats YYYY-MM-DD as DD.MM.YYYY. */
export const formatReleaseDate = (dateString: string): string => {
  if (!dateString) return 'Unknown';

  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');

  return `${day}.${month}.${date.getFullYear()}`;
};
