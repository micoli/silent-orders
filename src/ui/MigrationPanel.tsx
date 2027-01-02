import { texts } from '../i18n/texts'
import { Panel } from './Panel'

export const MigrationPanel = () => (
  <Panel title={texts.migrationTitle} button={texts.migrationWait}>
    <p role="status">{texts.migrationHint}</p>
  </Panel>
)
