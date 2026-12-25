interface Props {
  time: number
  length: number
  playing: boolean
  heatShown: boolean
  onTime: (time: number) => void
  onPlaying: (playing: boolean) => void
  onHeat: (shown: boolean) => void
}

export const Timeline = ({ time, length, playing, heatShown, onTime, onPlaying, onHeat }: Props) => (
  <footer>
    <button onClick={() => onPlaying(!playing)}>{playing ? '⏸' : '▶'} Patrols</button>
    <input type="range" min={0} max={length} step={0.25} value={time} onChange={(event) => onTime(Number(event.target.value))} />
    <output>{time.toFixed(1)} s</output>
    <button className={heatShown ? 'on' : ''} onClick={() => onHeat(!heatShown)}>
      Watched areas
    </button>
  </footer>
)
