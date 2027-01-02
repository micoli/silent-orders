import { TOOLS, type Tool } from './tools'

interface Props {
  name: Tool
  on: boolean
  onTool: (tool: Tool) => void
}

export const ToolLeaf = ({ name, on, onTool }: Props) => {
  const { label, key, icon } = TOOLS[name]
  return (
    <li>
      <button className={on ? 'on' : ''} title={`${label} (${key})`} onClick={() => onTool(name)}>
        {icon} {label}
      </button>
    </li>
  )
}
