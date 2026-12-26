/** Four woven ribbons: cyan, magenta, yellow, and the surrounding text color. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="4 4 40 40" aria-hidden="true">
      <path fill="#009fc7" d="M11 4h10v40H11z" />
      <path fill="#d6247f" d="M27 4h10v40H27z" />
      <path fill="#f5c400" d="M4 11h40v10H4z" />
      <path fill="currentColor" d="M4 27h40v10H4z" />
      <path fill="#009fc7" d="M11 11h10v10H11z" />
      <path fill="#d6247f" d="M27 27h10v10H27z" />
    </svg>
  )
}
