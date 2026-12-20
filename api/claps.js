export const isValid = (episode, visitor, count) =>
  /^[1-9]\d{0,3}$/.test(episode) && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(visitor)
  && Number.isInteger(count) && count >= 1 && count <= 10;

export function totals(rows) {
  const sums = {};
  for (const { partitionKey, count } of rows) sums[partitionKey] = (sums[partitionKey] ?? 0) + count;
  return sums;
}
