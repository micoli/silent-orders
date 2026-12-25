import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'
import { networkAddresses } from './api'

export const TryPanel = ({ onClose }: { onClose: () => void }) => {
  const [addresses, setAddresses] = useState<string[] | null>(null)
  useEffect(() => {
    void networkAddresses().then(setAddresses)
  }, [])
  const url = addresses?.[0] && `${addresses[0]}?try`
  return (
    <div className="try">
      <div>
        <h3>Play this draft</h3>
        <p>
          <a href="/?try" target="_blank" rel="noreferrer">
            On this computer
          </a>
        </p>
        {url && <QRCodeSVG value={url} size={220} marginSize={2} />}
        {url && <p>On a phone of the same network: {url}</p>}
        {addresses && !url && (
          <p>
            For a phone, stop this server and run <code>npm run phone</code>, then open the editor on port 5261.
          </p>
        )}
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
