import type { MissionJson } from '../shared/mission/schema'
import { isOffered, TOOLS, type Tool } from './tools'

interface Props {
  json: MissionJson
  tool: Tool
  onTool: (tool: Tool) => void
}

export const ToolPalette = ({ json, tool, onTool }: Props) => (
  <nav className="tools">
    {Object.entries(TOOLS)
      .filter(([name]) => isOffered(name as Tool, json))
      .map(([name, { label, key, icon }]) => (
        <button key={name} className={name === tool ? 'on' : ''} title={`${label} (${key})`} onClick={() => onTool(name as Tool)}>
          <span>{icon}</span>
          {label}
        </button>
      ))}
  </nav>
)
