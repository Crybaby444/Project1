/** A page's search parameter as one string: the first when it is given more than once. */
export const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** A `?page=` value as a page number: a whole number from 1, otherwise the first page. */
export const pageOf = (value: string | string[] | undefined) => {
  const n = Number(first(value));
  return Number.isInteger(n) && n >= 1 ? n : 1;
};
