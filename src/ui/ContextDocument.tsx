import { texts } from '../i18n/texts'

export const ContextDocument = ({ text }: { text: string }) => (
  <section className="context-document">
    <h3>{texts.attachedDocument}</h3>
    {text.split('\n\n').map((paragraph) => (
      <p key={paragraph}>{paragraph}</p>
    ))}
  </section>
)
