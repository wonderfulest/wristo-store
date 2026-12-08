/** Latin queries need two characters; a single Han character is a meaningful word. */
export const isSearchQuery = (value: string): boolean => {
  const query = value.normalize('NFKC').trim()
  return query.length >= 2 || /\p{Script=Han}/u.test(query)
}
