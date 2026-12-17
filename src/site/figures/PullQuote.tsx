// A pull quote repeats a sentence of Joshua's that follows it; aria-hidden, so a screen reader hears it
// once (budget pull-quote). Approved on /story/ 2026-12-15; used on /church/ from plan 2026-12-17.
export function PullQuote({ text }: { text?: string }) {
  if (!text) return null
  return <figure className="fig pull-quote" data-figure="pull-quote" aria-hidden="true"><p>{text}</p></figure>
}

export function firstSentence(text?: string) {
  return text?.match(/^[^.?!]+[.?!]/)?.[0]
}
