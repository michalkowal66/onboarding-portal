import { AwardIcon } from 'lucide-react'
import { certificateUrl } from '@/api/attempts'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Props = { attemptId: string; variant?: 'default' | 'outline'; className?: string; compact?: boolean }

/** Link do pobrania PDF. Uprawnienia i próg zaliczenia weryfikuje serwer. */
export function CertificateButton({ attemptId, variant = 'default', className, compact }: Props) {
  return (
    <a
      href={certificateUrl(attemptId)}
      download
      className={cn(buttonVariants({ variant, size: compact ? 'sm' : 'default' }), className)}
    >
      <AwardIcon />
      {compact ? 'Zaświadczenie' : 'Pobierz zaświadczenie (PDF)'}
    </a>
  )
}
