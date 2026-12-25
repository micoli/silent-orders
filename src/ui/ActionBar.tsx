import type { Play } from '../game/play'
import { texts } from '../i18n/texts'

interface Props {
  play: Play
  crawling: boolean
  sightShown: boolean
}

export const ActionBar = ({ play, crawling, sightShown }: Props) => (
  <div className="actions">
    <button className={crawling ? 'on' : ''} aria-pressed={crawling} onClick={() => play.toggleCrawl()}>
      <span className="icon">🐍</span>
      {texts.crawl}
    </button>
    <button className={sightShown ? 'on' : ''} aria-pressed={sightShown} aria-label={texts.showSight} onClick={() => play.toggleSight()}>
      <span className="icon">👁</span>
      {texts.sight}
    </button>
  </div>
)
