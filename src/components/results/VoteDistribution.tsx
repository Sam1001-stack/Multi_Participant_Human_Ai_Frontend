import { PlayerMark } from '@/components/common/PlayerMark'
import { PLAYER_SLOTS } from '@/config'
import { cn } from '@/lib/utils'
import type { RoundResult } from '@/types/experiment'

interface VoteDistributionProps {
  result: RoundResult
  selfName: string
}

export function VoteDistribution({ result, selfName }: VoteDistributionProps) {
  const names = Array.from(new Set([...PLAYER_SLOTS, ...Object.keys(result.votes)]))
  const total = names.reduce((sum, n) => sum + (result.votes[n] ?? 0), 0)

  return (
    <ul className="flex flex-col gap-4" aria-label={`Vote distribution, round ${result.round}`}>
      {names.map((name) => {
        const count = result.votes[name] ?? 0
        const share = total ? (count / total) * 100 : 0
        const winner = name === result.decision_maker
        return (
          <li key={name} className="flex items-center gap-3">
            <PlayerMark displayName={name} isSelf={name === selfName} size="sm" />
            <div className="flex flex-1 flex-col gap-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className={cn(winner && 'font-medium')}>
                  {name}
                  {name === selfName && <span className="text-muted-foreground"> (you)</span>}
                </span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  {count} {count === 1 ? 'vote' : 'votes'}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div
                  className={cn('h-full rounded-full', winner ? 'bg-primary' : 'bg-muted-foreground/40')}
                  style={{ width: `${share}%` }}
                />
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
