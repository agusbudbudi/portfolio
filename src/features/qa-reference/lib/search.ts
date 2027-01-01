/** Lowercase, accents stripped: search on the glossary / interview index pages. */
export const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
