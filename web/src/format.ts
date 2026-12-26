import { decimalsFor } from '../../shared/numbers.ts'
import type { RecipeData } from '../../shared/records.ts'

type Unit = RecipeData['unit']

/** At least `least` decimals, and up to `most` unless a small number needs more to show 3 significant digits. */
function show(value: number, least: number, most = least) {
  const counted = Math.abs(value) < 1e-9 ? 0 : value // calculation noise
  return counted.toLocaleString('en-US', {
    useGrouping: false,
    minimumFractionDigits: least,
    maximumFractionDigits: decimalsFor(counted, most, 3),
  })
}

/** Weights show to 0.01 g and shares to 0.001%. Smaller amounts get more decimals, so no dose reads as zero. */
export const formatWeight = (grams: number, unit: Unit) =>
  unit === 'g' ? `${show(grams, 2)} g` : `${show(grams / 1000, 3, 5)} kg`
export const formatShare = (share: number) => `${show(share, 3)} %`

/** Adds a plus sign to increases. Changes too small to display read as zero, without a minus sign. */
export function formatChange(change: number, format: (value: number) => string) {
  const size = format(Math.abs(change))
  if (!/[1-9]/.test(size)) return size
  return `${change > 0 ? '+' : '−'}${size}`
}

/** The size of a file or folder, such as 1.2 MB. */
export const formatSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`
