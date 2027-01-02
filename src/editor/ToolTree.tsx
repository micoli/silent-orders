import type { MissionJson } from '../shared/mission/schema'
import { modelsFor } from './availability'
import { ModelBranches } from './ModelBranches'
import { ToolLeaf } from './ToolLeaf'
import { TreeBranch } from './TreeBranch'
import { TOOL_GROUPS } from './toolGroups'
import { isOffered, type Tool } from './tools'

interface Props {
  json: MissionJson
  tool: Tool
  model: string
  onTool: (tool: Tool) => void
  onModel: (model: string) => void
}

export const ToolTree = ({ json, tool, model, onTool, onModel }: Props) => (
  <ul className="tree">
    <ToolLeaf name="select" on={tool === 'select'} onTool={onTool} />
    {TOOL_GROUPS.map(({ label, tools }) => (
      <TreeBranch key={label} id={`tools.${label}`} label={label}>
        {tools
          .filter((name) => isOffered(name, json))
          .map((name) => (
            <ToolLeaf key={name} name={name} on={tool === name} onTool={onTool} />
          ))}
        {label === 'Furniture' && (
          <ModelBranches
            models={modelsFor(json.era)}
            value={tool === 'furniture' || tool === 'destroy' ? model : null}
            onChange={onModel}
          />
        )}
      </TreeBranch>
    ))}
  </ul>
)
