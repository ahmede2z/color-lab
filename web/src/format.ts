import type { RecipeData } from '../../shared/records.ts'

type Unit = RecipeData['unit']

/** Weights show to 0.01 g and shares to 0.001%. */
export const formatWeight = (grams: number, unit: Unit) =>
  unit === 'g'
    ? `${grams.toFixed(2)} g`
    : `${(grams / 1000).toLocaleString('en-US', { useGrouping: false, minimumFractionDigits: 3, maximumFractionDigits: 5 })} kg`
export const formatShare = (share: number) => `${share.toFixed(3)} %`

/** Adds a plus sign to increases. Changes too small to display read as zero, without a minus sign. */
export function formatChange(change: number, format: (value: number) => string) {
  const size = format(Math.abs(change))
  if (!/[1-9]/.test(size)) return size
  return `${change > 0 ? '+' : '−'}${size}`
}
