/** A box that hides what's over two lines hides the tail of a "y" as well: only a title that's too long for them is put in one */
export const tails = (title: string, most = 34, clamp = 'line-clamp-2'): string => ([...title].reduce((n, c) => n + (c > '\u2e7f' ? 2 : 1), 0) <= most ? 'pb-[.1em]' : clamp);
