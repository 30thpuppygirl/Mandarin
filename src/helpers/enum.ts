/**
 * Gets the value of an enum given a key
 * @param {Record<string, string>} enumObj Enum object to search
 * @param {string} key Key to search for
 * @returns {string | undefined} Value of the enum key, or undefined if not found
 */
export function getValueFromKey(
  enumObj: Record<string, string>,
  key: string,
): string | undefined {
  return enumObj[key];
}

/**
 * Gets the key of an enum given a value
 * @param {Record<string, string>} enumObj Enum object to search
 * @param {string} value Value to search for
 * @returns {string | undefined} Key of the enum value, or undefined if not found
 */
export function getKeyFromValue(
  enumObj: Record<string, string>,
  value: string,
): string | undefined {
  return Object.keys(enumObj).find((key) => enumObj[key] === value);
}
