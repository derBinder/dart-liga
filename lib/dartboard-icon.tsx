import { ImageResponse } from 'next/og'

// Red field, white ring (two concentric circles) and a dot; no text (no next/font in ImageResponse).
export function dartboardIcon(size: number) {
  const ring = (d: number, w: number) => ({
    position: 'absolute' as const,
    width: size * d,
    height: size * d,
    borderRadius: '50%',
    border: `${size * w}px solid #fff`,
  })
  return new ImageResponse(
    (
      <div
        style={{ width: '100%', height: '100%', background: '#DC0D15', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <div style={{ ...ring(0.56, 0.04), display: 'flex' }} />
        <div style={{ ...ring(0.3, 0.04), display: 'flex' }} />
        <div style={{ position: 'absolute', width: size * 0.08, height: size * 0.08, borderRadius: '50%', background: '#fff', display: 'flex' }} />
      </div>
    ),
    { width: size, height: size },
  )
}
