/**
 * Balera wordmark and "A" mark, using the vector paths from the brand kit
 * (public/brand/*.svg). Letters take `currentColor` so the same component serves light
 * (forest) and dark (off-white) surfaces; the lime bar on the last A is fixed.
 */
const LETTERS = [
  {
    d: 'M0 0H23L31 8V17L26 22L33 28V40L25 48H0Z M9 8V18H20L22 16V10L20 8Z M9 27V40H22L24 38V29L22 27Z',
    x: 4,
  },
  { d: 'M12 0H25L39 48H28L18.5 15L9 48H-2Z', x: 45 },
  { d: 'M0 0H10V39H32V48H0Z', x: 89 },
  { d: 'M0 0H32V9H10V19H27V28H10V39H33V48H0Z', x: 127 },
  { d: 'M0 0H24L32 8V22L25 29L35 48H24L15 31H10V48H0Z M10 9V22H20L23 19V12L20 9Z', x: 167 },
  { d: 'M12 0H25L39 48H28L18.5 15L9 48H-2Z', x: 205 },
]
const A_BAR = 'M10 32H29L31.5 40H7.5Z'

export function BaleraLogo({
  className = '',
  title = 'Balera',
}: {
  className?: string
  title?: string
}) {
  return (
    <svg viewBox="0 0 248 64" role="img" aria-label={title} className={className}>
      <title>{title}</title>
      {LETTERS.map(({ d, x }) => (
        <path
          key={x}
          d={d}
          transform={`translate(${x} 8)`}
          fill="currentColor"
          fillRule="evenodd"
        />
      ))}
      <path d={A_BAR} transform="translate(205 8)" fill="#D6EE30" />
    </svg>
  )
}

/** The last "A" on its forest tile — favicon, avatar and tight spaces. */
export function BaleraMark({
  className = '',
  title = 'Balera',
}: {
  className?: string
  title?: string
}) {
  return (
    <svg viewBox="0 0 72 72" role="img" aria-label={title} className={className}>
      <title>{title}</title>
      <path d="M10 0H62L72 10V62L62 72H10L0 62V10Z" fill="#122922" />
      <path d={LETTERS[5].d} transform="translate(15 10) scale(1.1)" fill="#F3F6F2" />
      <path d={A_BAR} transform="translate(15 10) scale(1.1)" fill="#D6EE30" />
    </svg>
  )
}
