export default function <T>(arr: T[]): T[] {
  return arr.reduce((prev, curr) => {
    if (!prev.includes(curr)) {
      prev.push(curr);
    }

    return prev;
  }, [] as T[]);
}
