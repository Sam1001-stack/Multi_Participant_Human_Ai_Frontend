import { PlayerMark } from '@/components/common/PlayerMark'
import type { Participant } from '@/types/experiment'

interface ParticipantListProps {
  participants: Participant[]
  selfName: string
}

export function ParticipantList({ participants, selfName }: ParticipantListProps) {
  const sorted = [...participants].sort((a, b) => a.display_name.localeCompare(b.display_name))

  return (
    <section aria-labelledby="participants-heading" className="flex flex-col gap-3">
      <h2
        id="participants-heading"
        className="sr-only text-xs font-medium uppercase tracking-wider text-muted-foreground lg:not-sr-only"
      >
        Participants
      </h2>
      <ul className="flex flex-row flex-wrap gap-x-4 gap-y-2 lg:flex-col lg:gap-3">
        {sorted.map((p) => (
          <li key={p.participant_id} className="flex items-center gap-2.5">
            <PlayerMark displayName={p.display_name} isSelf={p.display_name === selfName} size="sm" />
            <span className="text-sm">
              {p.display_name}
              {p.display_name === selfName && <span className="text-muted-foreground"> (you)</span>}
            </span>
            {p.connected === false && <span className="text-xs text-muted-foreground">· away</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}
