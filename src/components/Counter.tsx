const fmt = new Intl.NumberFormat('en-US')

/**
 * A stat number, shown at its final value. It used to count up on scroll, but a
 * reader could quote a figure mid-animation (persona review defect c), so the
 * number now renders final from the first paint.
 */
export function Counter({ value, approx = false }: { value: number; approx?: boolean }) {
  const text = value >= 1_000_000 ? `${(value / 1_000_000).toFixed(2)}M` : fmt.format(value)
  return (
    <span className="num">
      {approx ? '~' : ''}
      {text}
    </span>
  )
}
