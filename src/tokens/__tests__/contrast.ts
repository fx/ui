import type { Oklch } from '../tokens'

type Rgb = readonly [number, number, number]

function linearLuminance([r, g, b]: Rgb): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** OKLCH → gamut-clipped linear sRGB (Björn Ottosson's OKLab matrices) → relative luminance. */
export function oklchLuminance({ l, c, h }: Oklch): number {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const lp = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const mp = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const sp = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  const clip = (v: number) => Math.min(1, Math.max(0, v))
  return linearLuminance([
    clip(4.0767416621 * lp - 3.3077115913 * mp + 0.2309699292 * sp),
    clip(-1.2684380046 * lp + 2.6097574011 * mp - 0.3413193965 * sp),
    clip(-0.0041960863 * lp - 0.7034186147 * mp + 1.707614701 * sp),
  ])
}

/** Relative luminance of a `#rrggbb` colour. */
export function hexLuminance(hex: string): number {
  const channel = (start: number) => {
    const v = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return linearLuminance([channel(1), channel(3), channel(5)])
}

/** WCAG contrast ratio of two relative luminances. */
export function contrastRatio(x: number, y: number): number {
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
