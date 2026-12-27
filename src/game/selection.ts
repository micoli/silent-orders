// The specialists a player's orders go to, the lead first. Never empty.
export type Selection = readonly number[]

export const toggled = (selection: Selection, index: number): number[] => {
  if (!selection.includes(index)) return [...selection, index]
  return selection.length > 1 ? selection.filter((each) => each !== index) : [...selection]
}

// Leaves out those who can no longer be given orders, but never everyone.
export const kept = (selection: Selection, isFit: (index: number) => boolean): number[] => {
  const fit = selection.filter(isFit)
  return fit.length ? fit : selection.slice(0, 1)
}
