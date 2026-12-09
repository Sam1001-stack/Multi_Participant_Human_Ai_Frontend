import { PlayerMark } from '@/components/common/PlayerMark'
import { PLAYER_SLOTS } from '@/config'
import { cn } from '@/lib/utils'
import type { Participant } from '@/types/experiment'

interface ParticipantSlotsProps {
  participants: Participant[]
  selfName: string
}

export function ParticipantSlots({ participants, selfName }: ParticipantSlotsProps) {
  const slotNames = Array.from(new Set([...PLAYER_SLOTS, ...participants.map((p) => p.display_name)]))

  return (
    <ul className="grid gap-3 sm:grid-cols-3" aria-label="Participant slots">
      {slotNames.map((name) => {
        const filled = participants.some((p) => p.display_name === name)
        const isSelf = name === selfName
        return (
          <li
            key={name}
            className={cn(
              'flex items-center gap-3 rounded-lg border bg-card p-4',
              !filled && 'border-dashed bg-transparent',
              isSelf && 'border-primary/40',
            )}
          >
            <PlayerMark displayName={name} isSelf={isSelf} muted={!filled} />
            <div className="flex flex-col">
              <span className={cn('text-sm font-medium', !filled && 'text-muted-foreground')}>
                {name}
                {isSelf && <span className="font-normal text-muted-foreground"> (you)</span>}
              </span>
              <span className="text-xs text-muted-foreground">{filled ? 'Joined' : 'Waiting…'}</span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
