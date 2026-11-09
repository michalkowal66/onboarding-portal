import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Props = { index: number; count: number; disabled?: boolean; onMove: (direction: -1 | 1) => void; label: string }

export function ReorderButtons({ index, count, disabled, onMove, label }: Props) {
  return (
    <div className="flex flex-col">
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={`Przesuń w górę: ${label}`}
        disabled={disabled || index === 0}
        onClick={() => onMove(-1)}
      >
        <ArrowUpIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={`Przesuń w dół: ${label}`}
        disabled={disabled || index === count - 1}
        onClick={() => onMove(1)}
      >
        <ArrowDownIcon />
      </Button>
    </div>
  )
}
