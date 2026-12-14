const BARS = [
  { x: 0, height: 12, fill: 'var(--color-accent)', opacity: 0.32 },
  { x: 7.8, height: 12, fill: 'var(--color-accent)', opacity: 0.32 },
  { x: 15.6, height: 24, fill: 'var(--color-accent)', opacity: 1 },
  { x: 23.4, height: 12, fill: 'var(--color-accent)', opacity: 0.32 },
  { x: 31.2, height: 12, fill: 'var(--color-accent)', opacity: 0.32 },
  { x: 39, height: 34, fill: 'var(--color-data-orange-3)', opacity: 1 },
  { x: 46.8, height: 12, fill: 'var(--color-accent)', opacity: 0.32 },
] as const

const VIEW_HEIGHT = 34

/** 로그인·회원가입 화면 상단의 월간 결제 막대 모양 심볼 */
export function BrandMark() {
  return (
    <svg width={52} height={VIEW_HEIGHT} viewBox="0 0 52 34" aria-hidden="true">
      {BARS.map(({ x, height, fill, opacity }) => (
        <rect
          key={x}
          x={x}
          y={VIEW_HEIGHT - height}
          width={5.2}
          height={height}
          rx={2}
          fill={fill}
          fillOpacity={opacity}
        />
      ))}
    </svg>
  )
}
