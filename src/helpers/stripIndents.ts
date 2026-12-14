/**
 * Removes all leading whitespace from a line
 * @param {string} str Dirty string
 * @returns {string} Clean string
 */
export default function (str: string): string {
  return String(str).replace(/^\s+/gm, "");
}
