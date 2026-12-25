import { texts } from '../i18n/texts'
import { operationOf } from '../releases/release'
import type { NewRelease } from './useNewRelease'

export const NewReleaseBanner = ({ tag, onPostpone }: NewRelease) => (
  <aside className="new-release" role="status">
    <p>
      <strong>{texts.newRelease}</strong>
      <small>{texts.operation(operationOf(tag))}</small>
    </p>
    <button className="main" onClick={() => location.reload()}>
      {texts.loadRelease}
    </button>
    <button onClick={onPostpone}>{texts.later}</button>
  </aside>
)
