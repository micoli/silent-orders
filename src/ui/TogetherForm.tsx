import { useState } from 'react'
import { texts } from '../i18n/texts'
import { cleanCode, isCode } from '../net/identity'

interface Props {
  name: string
  code: string
  onHost: (name: string) => void
  onJoin: (code: string, name: string) => void
}

export const TogetherForm = ({ name: known, code: invited, onHost, onJoin }: Props) => {
  const [name, setName] = useState(known)
  const [code, setCode] = useState(invited)
  const named = name.trim() !== ''
  return (
    <div className="form">
      <label>
        {texts.yourName}
        <input value={name} maxLength={20} autoComplete="nickname" onChange={(event) => setName(event.target.value)} />
      </label>
      {!invited && (
        <button className="main" disabled={!named} onClick={() => onHost(name.trim())}>
          {texts.host}
        </button>
      )}
      <label>
        {texts.code}
        <input value={code} autoCapitalize="characters" autoComplete="off" onChange={(event) => setCode(cleanCode(event.target.value))} />
      </label>
      <button className={invited ? 'main' : ''} disabled={!named || !isCode(code)} onClick={() => onJoin(code, name.trim())}>
        {texts.join}
      </button>
    </div>
  )
}
