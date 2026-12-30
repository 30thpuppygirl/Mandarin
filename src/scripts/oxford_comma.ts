/**
 * Converts a string array into an Oxford comma formatted
 * string
 */
export default function (...items: string[]): string {
  if (items.length === 0) {
    return '';
  } else if (items.length === 1) {
    return items[0];
  } else if (items.length === 2) {
    return `${items[0]} and ${items[1]}`;
  } else {
    const last = items.pop();
    return `${items.join(', ')}, and ${last}`;
  }
}
