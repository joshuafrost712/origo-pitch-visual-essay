/** A small drawn arrow between steps: right on a laptop, down on a phone (CSS turns it). */
export function Arrow() {
  return (
    <svg className="fig-arrow" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  )
}
