interface Props {
  title: string
  text?: string
  lines: string[]
  button: string
  onButton: () => void
  other?: { label: string; onUse: () => void }
}

export const Panel = ({ title, text, lines, button, onButton, other }: Props) => (
  <div className="panel">
    <div role="dialog" aria-label={title}>
      <h1>{title}</h1>
      {text && <p className="text">{text}</p>}
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <button onClick={onButton}>{button}</button>
      {other && (
        <button className="plain" onClick={other.onUse}>
          {other.label}
        </button>
      )}
    </div>
  </div>
)
