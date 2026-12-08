type Props = { items: string[]; speed?: number; className?: string; reverse?: boolean }

/** Infinite ticker. Items are duplicated so the loop is seamless. */
export default function Marquee({ items, speed = 28, className = '', reverse = false }: Props) {
  const row = items.flatMap((item, i) => [
    <span className="marquee__item" key={`${item}-${i}`}>
      {item}
      <span className="star">✦</span>
    </span>,
  ])
  return (
    <div className={`marquee ${className}`} aria-hidden>
      <div
        className="marquee__track"
        style={{ ['--speed' as string]: `${speed}s`, animationDirection: reverse ? 'reverse' : 'normal' }}
      >
        {row}
        {row}
        {row}
        {row}
      </div>
    </div>
  )
}
