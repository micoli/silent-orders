interface Props {
  title: string
  lines: string[]
  button: string
  onButton: () => void
}

export const Panel = ({ title, lines, button, onButton }: Props) => (
  <div className="panel">
    <div role="dialog" aria-label={title}>
      <h1>{title}</h1>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <button onClick={onButton}>{button}</button>
    </div>
  </div>
)
