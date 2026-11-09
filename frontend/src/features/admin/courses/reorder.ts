/** Zwraca identyfikatory po przesunięciu elementu o jedną pozycję. */
export function moveId(ids: number[], index: number, direction: -1 | 1): number[] {
  const target = index + direction
  if (target < 0 || target >= ids.length) return ids
  const next = [...ids]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}
