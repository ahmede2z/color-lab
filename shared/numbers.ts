/** Turns Arabic and Persian digits into Western digits. */
export function westernDigits(text: string): string {
  return text.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) % 16))
}

/**
 * Reads a typed number. Blank gives null and anything unclear gives NaN.
 * A Western comma is unclear on purpose: "1,500" could mean 1500 or 1.5.
 */
export function readNumber(text: string): number | null {
  const typed = westernDigits(text.trim()).replace('٫', '.')
  if (typed === '') return null
  const plain = /^-?\d{1,3}(٬\d{3})+(\.\d*)?$/.test(typed) ? typed.replaceAll('٬', '') : typed
  return /^-?(\d+\.?\d*|\.\d+)$/.test(plain) ? Number(plain) : NaN
}

/** Writes a number for an input box: no grouping, no exponent, no trailing zeros. */
export function plainNumber(value: number, decimals = 10): string {
  const text = decimals > 0 ? value.toFixed(decimals).replace(/0+$/, '').replace(/\.$/, '') : value.toFixed(0)
  return text === '-0' ? '0' : text
}
