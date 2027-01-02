// How many drawings a model has, all of the same footprint.
export const VARIANTS: Record<string, number> = {
  tree: 3,
  pine: 3,
  'snowy-pine': 3,
  'dead-tree': 2,
  palm: 2,
  bush: 3,
  hedge: 2,
  rock: 3,
  'big-rock': 2,
  snowdrift: 2,
  deportee: 4,
  'prisoner-of-war': 4,
  mourner: 3,
  expatriate: 4,
}

export const variantName = (model: string, index: number) => (index ? `${model}-${index + 1}` : model)
