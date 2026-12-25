import type { SpecialistKind } from '../shared/mission/schema'

const fr = {
  objective: 'Amène toute l’équipe dans la zone bleue',
  extracted: 'Équipe extraite',
  replay: 'Rejouer',
  unreachable: 'Inaccessible',
  crawl: 'Ramper',
  sight: 'Vue',
  showSight: 'Afficher ce que voit le spécialiste',
  rotateLeft: 'Tourner à gauche',
  rotateRight: 'Tourner à droite',
  levelUp: 'Voir le niveau du dessus',
  levelDown: 'Voir le niveau du dessous',
  level: (level: number) => (level ? `Niveau ${level}` : 'Sol'),
  specialists: {
    infiltrator: 'Infiltrateur',
    marksman: 'Tireur',
    sapper: 'Sapeur',
    diver: 'Nageur',
    spy: 'Espion',
    technician: 'Technicien',
  } satisfies Record<SpecialistKind, string>,
}

export type Texts = typeof fr

const en: Texts = {
  objective: 'Bring the whole team to the blue zone',
  extracted: 'Team extracted',
  replay: 'Play again',
  unreachable: 'Out of reach',
  crawl: 'Crawl',
  sight: 'Sight',
  showSight: 'Show what the specialist sees',
  rotateLeft: 'Turn left',
  rotateRight: 'Turn right',
  levelUp: 'View the level above',
  levelDown: 'View the level below',
  level: (level) => (level ? `Level ${level}` : 'Ground'),
  specialists: {
    infiltrator: 'Infiltrator',
    marksman: 'Marksman',
    sapper: 'Sapper',
    diver: 'Diver',
    spy: 'Spy',
    technician: 'Technician',
  },
}

export const language: 'fr' | 'en' = navigator.language.startsWith('fr') ? 'fr' : 'en'
export const texts: Texts = language === 'fr' ? fr : en
