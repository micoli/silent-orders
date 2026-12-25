import { useSyncExternalStore } from 'react'
import { onSpecialistNames, type SpecialistNames, specialistNames } from '../game/specialistNames'

export const useSpecialistNames = (): SpecialistNames => useSyncExternalStore(onSpecialistNames, specialistNames)
