export type Entry = 'weight' | 'percent'

export type CalculationInput = {
  entry: Entry
  /** Desired batch in grams. */
  batch: number | null
  /** In percentage entry, the ingredient that takes whatever is left of 100%. */
  fillKey: string | null
  /** Quantities are grams or percentages, depending on `entry`. */
  lines: { key: string; quantity: number | null }[]
}

export type Calculation = {
  lines: { key: string; weight: number | null; share: number | null }[]
  totalWeight: number | null
  totalShare: number | null
  /** Total minus what it should be: grams for weights, percentage points for percentages. */
  difference: number | null
  status:
    | 'empty' // nothing to add up yet
    | 'open' // weights without a desired batch
    | 'match'
    | 'mismatch'
    | 'overfilled' // the other ingredients already pass 100%
}

const TOLERANCE = 0.01
const ROUNDING = 1e-9 // absorbs binary fractions such as 0.1 + 0.2

const sum = (values: (number | null)[]) => values.reduce<number>((total, value) => total + (value ?? 0), 0)
const compare = (difference: number, tolerance = TOLERANCE) => (Math.abs(difference) <= tolerance + ROUNDING ? 'match' : 'mismatch')

export function calculate(input: CalculationInput): Calculation {
  return input.entry === 'weight' ? fromWeights(input) : fromShares(input)
}

function fromWeights({ batch, lines }: CalculationInput): Calculation {
  const totalWeight = sum(lines.map((line) => line.quantity))
  const isEmpty = totalWeight <= 0
  const difference = batch === null || isEmpty ? null : totalWeight - batch
  // 0.01 g, but no more than 0.01% of the batch, so a missing dose shows in a small batch too.
  const tolerance = Math.min(TOLERANCE, (batch ?? 0) * 0.0001)
  return {
    lines: lines.map(({ key, quantity }) => ({
      key,
      weight: quantity,
      share: quantity === null || isEmpty ? null : (quantity / totalWeight) * 100,
    })),
    totalWeight,
    totalShare: isEmpty ? null : 100,
    difference,
    status: isEmpty ? 'empty' : difference === null ? 'open' : compare(difference, tolerance),
  }
}

function fromShares({ batch, fillKey, lines }: CalculationInput): Calculation {
  const others = sum(lines.map((line) => (line.key === fillKey ? null : line.quantity)))
  const rest = 100 - others
  const overfilled = lines.some((line) => line.key === fillKey) && rest < -ROUNDING
  const shares = lines.map(({ key, quantity }) => ({
    key,
    share: key !== fillKey ? quantity : overfilled ? null : Math.max(rest, 0),
  }))
  const totalShare = sum(shares.map((line) => line.share))
  const weigh = (share: number | null) => (share === null || batch === null ? null : (batch * share) / 100)
  const isEmpty = totalShare <= 0
  const difference = isEmpty ? null : totalShare - 100
  return {
    lines: shares.map(({ key, share }) => ({ key, share, weight: weigh(share) })),
    totalWeight: isEmpty ? null : weigh(totalShare),
    totalShare: isEmpty ? null : totalShare,
    difference,
    status: overfilled ? 'overfilled' : difference === null ? 'empty' : compare(difference),
  }
}
