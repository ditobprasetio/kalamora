interface BrandLogoProps {
  variant?: 'lockup' | 'symbol' | 'symbol-reverse'
  className?: string
}

const sources = {
  lockup: '/brand/logo/kalamora-lockup-horizontal-color.svg',
  symbol: '/brand/logo/kalamora-symbol-color.svg',
  'symbol-reverse': '/brand/logo/kalamora-symbol-color-reverse.svg',
} as const

const labels = {
  lockup: 'Kalamora',
  symbol: 'Kalamora',
  'symbol-reverse': 'Kalamora',
} as const

export function BrandLogo({ variant = 'lockup', className = '' }: BrandLogoProps) {
  return (
    <img
      src={sources[variant]}
      alt={labels[variant]}
      className={`block w-auto shrink-0 ${className}`}
      width={variant === 'lockup' ? 1376 : 256}
      height={variant === 'lockup' ? 165 : 256}
    />
  )
}
