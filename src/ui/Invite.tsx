import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { texts } from '../i18n/texts'
import { inviteUrl } from '../net/identity'

export const Invite = ({ code }: { code: string }) => {
  const [copied, setCopied] = useState(false)
  const url = inviteUrl(code)
  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => {},
    )
  return (
    <div className="invite">
      <QRCodeSVG value={url} level="M" size={170} marginSize={2} />
      <p>{texts.invite}</p>
      <button onClick={copy}>{copied ? texts.copied : texts.copy}</button>
    </div>
  )
}
