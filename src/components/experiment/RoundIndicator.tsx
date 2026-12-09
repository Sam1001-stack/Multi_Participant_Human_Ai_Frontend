import { cn } from '@/lib/utils'

export function RoundIndicator({ round, total }: { round: number; total: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-xs font-medium uppercase tracking-wider text-primary">
        Round {round} of {total}
      </span>
      <span className="flex gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn('h-1 w-6 rounded-full', i < round ? 'bg-primary' : 'bg-input')}
          />
        ))}
      </span>
    </div>
  )
}
