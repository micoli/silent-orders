export const Problems = ({ problems }: { problems: string[] }) => (
  <section className={problems.length ? 'problems' : 'problems none'}>
    <h3>{problems.length ? `${problems.length} to fix` : 'Playable'}</h3>
    <ul>
      {problems.map((problem) => (
        <li key={problem}>{problem}</li>
      ))}
    </ul>
  </section>
)
