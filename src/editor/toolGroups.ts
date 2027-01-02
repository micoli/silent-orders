import type { Tool } from './tools'

// Every tool but the selection one, which stands alone.
export const TOOL_GROUPS: { label: string; tools: Exclude<Tool, 'select'>[] }[] = [
  { label: 'Environment', tools: ['room', 'floor', 'surface', 'wall', 'fence', 'door', 'ladder', 'stairs', 'climb', 'airlock', 'panel'] },
  { label: 'Persons', tools: ['start', 'guard', 'ward', 'crowd'] },
  { label: 'Furniture', tools: ['furniture'] },
  { label: 'Machines', tools: ['vehicle', 'drone', 'camera'] },
  { label: 'Security', tools: ['alarm', 'reinforcements', 'restricted', 'airStation'] },
  { label: 'Objectives', tools: ['take', 'destroy', 'reach', 'escort', 'extraction'] },
]
