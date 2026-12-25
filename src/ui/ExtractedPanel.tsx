import { texts } from '../i18n/texts'

export const ExtractedPanel = ({ onReplay }: { onReplay: () => void }) => (
  <div className="panel">
    <div>
      <h1>{texts.extracted}</h1>
      <button onClick={onReplay}>{texts.replay}</button>
    </div>
  </div>
)
