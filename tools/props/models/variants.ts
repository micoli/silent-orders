import { bareTree, broadleaf, fir, palmTree, shrub, trimmedHedge } from '../plants.ts'

// Other drawings of the plants of `outdoors.ts`, which the game picks from the place they stand at.
export const tree2 = () => broadleaf(1)
export const tree3 = () => broadleaf(2)
export const pine2 = () => fir(1)
export const pine3 = () => fir(2)
export const snowyPine2 = () => fir(1, true)
export const snowyPine3 = () => fir(2, true)
export const deadTree2 = () => bareTree(1)
export const palm2 = () => palmTree(1)
export const bush2 = () => shrub(1)
export const bush3 = () => shrub(2)
export const hedge2 = () => trimmedHedge(1)
