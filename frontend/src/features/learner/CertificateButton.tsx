import { AwardIcon } from 'lucide-react'
import { certificateUrl } from '@/api/attempts'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Props = {
  attemptId: string
  variant?: 'default' | 'outline'
  className?: string
  compact?: boolean
  /** Na wąskim ekranie pokazuj tylko ikonę (np. w tabelach). */
  iconOnlyOnMobile?: boolean
}

/** Link do pobrania PDF. Uprawnienia i próg zaliczenia weryfikuje serwer. */
export function CertificateButton({ attemptId, variant = 'default', className, compact, iconOnlyOnMobile }: Props) {
  const label = compact ? 'Zaświadczenie' : 'Pobierz zaświadczenie (PDF)'
  return (
    <a
      href={certificateUrl(attemptId)}
      download
      aria-label={label}
      title={label}
      className={cn(buttonVariants({ variant, size: compact ? 'sm' : 'default' }), className)}
    >
      <AwardIcon />
      <span className={iconOnlyOnMobile ? 'hidden sm:inline' : undefined}>{label}</span>
    </a>
  )
}
