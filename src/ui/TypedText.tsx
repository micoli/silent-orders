import { Fragment } from 'react'

const SECONDS_PER_WORD = 0.13

export const TypedText = ({ text }: { text: string }) => (
  <p className="typed" aria-label={text}>
    {text.split(' ').map((word, i) => (
      <Fragment key={i}>
        <span aria-hidden="true" style={{ animationDelay: `${0.8 + i * SECONDS_PER_WORD}s` }}>
          {word}
        </span>{' '}
      </Fragment>
    ))}
  </p>
)
