import type { DummyShot, GalleryPhoto, Slot, SlotTransform } from '../data/types'
import { safeFileSlug } from './format'
import { clampTransform, DEFAULT_TRANSFORM } from './transform'

interface BrandTokens {
  surface: string
  surfaceRaised: string
  ink: string
  inkInverse: string
  inkInverseMuted: string
  accent: string
}

function readBrandTokens(): BrandTokens {
  const styles = getComputedStyle(document.documentElement)
  const read = (name: string): string => styles.getPropertyValue(name).trim()
  return {
    surface: read('--color-surface'),
    surfaceRaised: read('--color-surface-raised'),
    ink: read('--color-ink'),
    inkInverse: read('--color-ink-inverse'),
    inkInverseMuted: read('--color-ink-inverse-muted'),
    accent: read('--color-accent'),
  }
}

function escapeText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function photoMarkup(shot: DummyShot, tokens: BrandTokens): string {
  const variant = Math.abs(shot.seed) % 4
  if (variant === 0) {
    return [
      `<rect width="120" height="150" fill="${tokens.ink}"/>`,
      `<circle cx="60" cy="52" r="22" fill="${tokens.surface}"/>`,
      `<rect x="30" y="78" width="60" height="72" fill="${tokens.surface}"/>`,
      `<rect x="88" y="10" width="6" height="18" fill="${tokens.accent}"/>`,
      `<text x="10" y="140" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" fill="${tokens.inkInverse}">${shot.index}</text>`,
    ].join('')
  }
  if (variant === 1) {
    return [
      `<rect width="120" height="150" fill="${tokens.surfaceRaised}"/>`,
      `<circle cx="42" cy="50" r="18" fill="${tokens.ink}"/>`,
      `<circle cx="82" cy="66" r="14" fill="${tokens.ink}"/>`,
      `<rect x="20" y="78" width="44" height="72" fill="${tokens.ink}"/>`,
      `<rect x="70" y="88" width="34" height="62" fill="${tokens.ink}"/>`,
      `<rect x="10" y="10" width="5" height="20" fill="${tokens.accent}"/>`,
      `<text x="10" y="140" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" fill="${tokens.ink}">${shot.index}</text>`,
    ].join('')
  }
  if (variant === 2) {
    return [
      `<rect width="120" height="150" fill="${tokens.surface}"/>`,
      `<rect x="16" y="16" width="88" height="96" fill="none" stroke="${tokens.ink}" stroke-width="4"/>`,
      `<circle cx="60" cy="58" r="20" fill="${tokens.ink}"/>`,
      `<rect x="34" y="144" width="52" height="8" fill="${tokens.accent}"/>`,
      `<text x="10" y="140" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" fill="${tokens.ink}">${shot.index}</text>`,
    ].join('')
  }
  return [
    `<rect width="120" height="150" fill="${tokens.ink}"/>`,
    `<rect x="18" y="20" width="84" height="70" fill="${tokens.inkInverseMuted}"/>`,
    `<circle cx="38" cy="88" r="12" fill="${tokens.inkInverse}"/>`,
    `<circle cx="78" cy="94" r="16" fill="${tokens.inkInverse}"/>`,
    `<rect x="54" y="44" width="6" height="22" fill="${tokens.accent}"/>`,
    `<text x="10" y="140" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" fill="${tokens.inkInverse}">${shot.index}</text>`,
  ].join('')
}

function slotMarkup(
  slot: Slot,
  shot: DummyShot | null,
  transform: SlotTransform,
  index: number,
  tokens: BrandTokens,
  canvasWidth: number,
  canvasHeight: number,
): string {
  const x = (slot.x * canvasWidth) / 100
  const y = (slot.y * canvasHeight) / 100
  const w = (slot.w * canvasWidth) / 100
  const h = (slot.h * canvasHeight) / 100
  const clipId = `kalamora-slot-${index}`
  const clamped = clampTransform(transform, slot, canvasWidth, canvasHeight)
  const cx = x + w / 2
  const cy = y + h / 2
  const tx = cx + clamped.offsetX * w
  const ty = cy + clamped.offsetY * h
  const inner = shot
    ? [
        `<defs><clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath></defs>`,
        `<g clip-path="url(#${clipId})">`,
        `<g transform="translate(${tx} ${ty}) scale(${clamped.scale}) translate(${-cx} ${-cy})">`,
        `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 120 150" preserveAspectRatio="xMidYMid slice">${photoMarkup(shot, tokens)}</svg>`,
        `</g>`,
        `</g>`,
      ].join('')
    : ''
  return [
    inner,
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${tokens.ink}" stroke-width="4"/>`,
  ].join('')
}

export function buildPhotoSvg(photo: GalleryPhoto): string {
  const tokens = readBrandTokens()
  const width = photo.width || 900
  const height = photo.height || 1200
  const slots = photo.shots
    .map((shot, index) =>
      slotMarkup(
        photo.slots[index],
        shot,
        photo.transforms?.[index] ?? DEFAULT_TRANSFORM,
        index,
        tokens,
        width,
        height,
      ),
    )
    .join('')
  const title = escapeText(`${photo.templateName}, Kalamora`)
  const background = photo.image
    ? `<image href="${escapeText(photo.image)}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice"/>`
    : `<rect width="${width}" height="${height}" fill="${tokens.surface}"/>`
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${title}">`,
    `<title>${title}</title>`,
    background,
    slots,
    `</svg>`,
  ].join('')
}

export function downloadPhotoSvg(photo: GalleryPhoto): void {
  const svg = buildPhotoSvg(photo)
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `kalamora-${safeFileSlug(photo.templateName)}-${photo.createdAt.slice(0, 10)}.svg`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
