import { texts } from '../i18n/texts'
import { Panel } from './Panel'

export const InstallHelp = ({ onClose }: { onClose: () => void }) => (
  <Panel title={texts.installGame} button={texts.close} onButton={onClose}>
    <p>{navigator.maxTouchPoints > 0 ? texts.installOnPhone : texts.installOnMac}</p>
    <p className="hint">{texts.installStartsEmpty}</p>
  </Panel>
)
