import { calculate } from './calculate.ts'
import type { Ingredient, RecipeData } from './records.ts'
import { searchKey } from './search.ts'

type Amount = { weight: number | null; share: number | null }

export type CompareRow = {
  key: string
  name: string
  a: Amount | null
  b: Amount | null
  /** B minus A. Null when either side is missing or unknown. */
  weightChange: number | null
  shareChange: number | null
}

const change = (a: number | null | undefined, b: number | null | undefined) =>
  a === null || a === undefined || b === null || b === undefined ? null : b - a

export function amounts(recipe: RecipeData) {
  return calculate({ ...recipe, lines: recipe.ingredients })
}

type Match = (a: Ingredient['material'], b: Ingredient['material']) => boolean
const sameMaterial: Match = (a, b) => a.id !== null && a.id === b.id
// Two saved materials can share a name, so names only count when at least one side is just typed text.
const sameName: Match = (a, b) => (a.id === null || b.id === null) && searchKey(a.name) === searchKey(b.name)

export function compareRecipes(a: RecipeData, b: RecipeData) {
  const [amountsA, amountsB] = [amounts(a), amounts(b)]
  const partner = new Map<number, number>()
  const taken = new Set<number>()
  for (const matches of [sameMaterial, sameName]) {
    a.ingredients.forEach((line, i) => {
      if (partner.has(i)) return
      const j = b.ingredients.findIndex((other, index) => !taken.has(index) && matches(line.material, other.material))
      if (j === -1) return
      partner.set(i, j)
      taken.add(j)
    })
  }

  const row = (name: string, i: number | null, j: number | null): CompareRow => {
    const left = i === null ? null : amountsA.lines[i]!
    const right = j === null ? null : amountsB.lines[j]!
    return {
      key: `${i}-${j}`,
      name,
      a: left && { weight: left.weight, share: left.share },
      b: right && { weight: right.weight, share: right.share },
      weightChange: change(left?.weight, right?.weight),
      shareChange: change(left?.share, right?.share),
    }
  }
  return {
    rows: [
      ...a.ingredients.map((line, i) => row(line.material.name, i, partner.get(i) ?? null)),
      ...b.ingredients.flatMap((line, j) => (taken.has(j) ? [] : [row(line.material.name, null, j)])),
    ],
    totals: {
      a: amountsA.totalWeight,
      b: amountsB.totalWeight,
      change: change(amountsA.totalWeight, amountsB.totalWeight),
    },
  }
}
