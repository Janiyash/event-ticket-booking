const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)
export function Poster({
  code,
  name,
  src,
  className = '',
}: {
  code: string
  name: string
  src?: string | null
  className?: string
}) {
  if (src) return <img src={src} alt="" loading="lazy" className={`object-cover ${className}`} />
  const h = hue(code),
    r = (i: number) => 20 + ((h * (i + 3)) % 60)
  return (
    <svg
      role="img"
      aria-label={`Artwork for ${name}`}
      viewBox="0 0 120 150"
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <rect width="120" height="150" fill={`hsl(${h} 75% 46%)`} />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle
          key={i}
          cx={r(i) + i * 14}
          cy={30 + i * 24}
          r={10 + ((h + i * 13) % 34)}
          fill="none"
          stroke={`hsl(${(h + i * 38) % 360} 90% ${72 + i * 3}%)`}
          strokeWidth={i % 2 ? 1.5 : 5}
        />
      ))}
      <rect y="118" width="120" height="32" fill={`hsl(${h} 70% 32%)`} />
    </svg>
  )
}
