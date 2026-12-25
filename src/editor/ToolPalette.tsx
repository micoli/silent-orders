import { TOOLS, type Tool } from './tools'

interface Props {
  tool: Tool
  onTool: (tool: Tool) => void
}

export const ToolPalette = ({ tool, onTool }: Props) => (
  <nav className="tools">
    {Object.entries(TOOLS).map(([name, { label, key, icon }]) => (
      <button key={name} className={name === tool ? 'on' : ''} title={`${label} (${key})`} onClick={() => onTool(name as Tool)}>
        <span>{icon}</span>
        {label}
      </button>
    ))}
  </nav>
)
