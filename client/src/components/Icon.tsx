import backIcon from '../assets/brand/icons/back.svg?raw'
import cameraIcon from '../assets/brand/icons/camera.svg?raw'
import checkIcon from '../assets/brand/icons/check.svg?raw'
import clockIcon from '../assets/brand/icons/clock.svg?raw'
import closeIcon from '../assets/brand/icons/close.svg?raw'
import deleteIcon from '../assets/brand/icons/delete.svg?raw'
import downloadIcon from '../assets/brand/icons/download.svg?raw'
import editIcon from '../assets/brand/icons/edit.svg?raw'
import flipCameraIcon from '../assets/brand/icons/flip-camera.svg?raw'
import galleryIcon from '../assets/brand/icons/gallery.svg?raw'
import moveIcon from '../assets/brand/icons/move.svg?raw'
import plusIcon from '../assets/brand/icons/plus.svg?raw'
import resizeIcon from '../assets/brand/icons/resize.svg?raw'
import saveIcon from '../assets/brand/icons/save.svg?raw'
import shutterIcon from '../assets/brand/icons/shutter.svg?raw'
import timerIcon from '../assets/brand/icons/timer.svg?raw'

const eyeIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Kalamora eye icon</title><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>`
const eyeOffIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Kalamora eye-off icon</title><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M6.61 6.61A18.15 18.15 0 0 0 2 12s3.5 8 10 8a9.74 9.74 0 0 0 5.39-1.61"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M2 2l20 20"/></svg>`

const rawIcons = {
  back: backIcon,
  camera: cameraIcon,
  check: checkIcon,
  clock: clockIcon,
  close: closeIcon,
  delete: deleteIcon,
  download: downloadIcon,
  edit: editIcon,
  eye: eyeIcon,
  'eye-off': eyeOffIcon,
  'flip-camera': flipCameraIcon,
  gallery: galleryIcon,
  move: moveIcon,
  plus: plusIcon,
  resize: resizeIcon,
  save: saveIcon,
  shutter: shutterIcon,
  timer: timerIcon,
} as const

export type IconName = keyof typeof rawIcons

function innerMarkup(raw: string): string {
  return raw
    .replace(/<title>[\s\S]*?<\/title>/g, '')
    .replace(/^<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '')
    .trim()
}

interface IconProps {
  name: IconName
  className?: string
  label?: string
}

export function Icon({ name, className = 'size-6', label }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} shrink-0`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      dangerouslySetInnerHTML={{ __html: innerMarkup(rawIcons[name]) }}
    />
  )
}
