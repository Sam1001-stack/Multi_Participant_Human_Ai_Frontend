import { Clock } from 'lucide-react'
import { formatSeconds, useCountdown } from '@/hooks/useCountdown'
import { cn } from '@/lib/utils'

interface CountdownTimerProps {
  endsAt: number | null
  totalSeconds?: number
  closed: boolean
}

export function CountdownTimer({ endsAt, totalSeconds = 60, closed }: CountdownTimerProps) {
  const { remaining, elapsed } = useCountdown(endsAt)
  const fraction = remaining === null ? 0 : Math.min(1, remaining / Math.max(totalSeconds, remaining, 1))
  const urgent = remaining !== null && remaining <= 10 && !closed

  const label = closed
    ? 'Discussion closed'
    : remaining === null
      ? 'Waiting for timer'
      : elapsed
        ? 'Ending round…'
        : `${formatSeconds(remaining)} remaining`

  return (
    <div className="flex w-full flex-col gap-2 md:w-48">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="size-3.5" aria-hidden="true" />
          Time left
        </span>
        <span
          className={cn(
            'font-mono text-2xl font-medium tabular-nums',
            urgent ? 'text-destructive' : 'text-foreground',
            closed && 'text-muted-foreground',
          )}
          aria-hidden="true"
        >
          {closed || remaining === null ? '0:00' : formatSeconds(remaining)}
        </span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          className={cn('h-full rounded-full transition-[width] duration-300', urgent ? 'bg-destructive' : 'bg-primary')}
          style={{ width: `${closed ? 0 : fraction * 100}%` }}
        />
      </div>
      <span className="sr-only" aria-live={urgent ? 'assertive' : 'off'}>
        {label}
      </span>
    </div>
  )
}
