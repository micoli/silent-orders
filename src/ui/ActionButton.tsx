interface Props {
  icon: string
  label: string
  on: boolean
  disabled: boolean
  onUse: () => void
}

export const ActionButton = ({ icon, label, on, disabled, onUse }: Props) => (
  <button className={on ? 'on' : ''} aria-pressed={on} disabled={disabled} onClick={onUse}>
    <span className="icon">{icon}</span>
    {label}
  </button>
)
