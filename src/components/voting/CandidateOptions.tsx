import { Check } from 'lucide-react'
import { PlayerMark } from '@/components/common/PlayerMark'
import { cn } from '@/lib/utils'

interface CandidateOptionsProps {
  candidates: string[]
  selfName: string
  allowSelfVote: boolean
  selected: string | null
  disabled: boolean
  onSelect: (name: string) => void
}

export function CandidateOptions({
  candidates,
  selfName,
  allowSelfVote,
  selected,
  disabled,
  onSelect,
}: CandidateOptionsProps) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-3" disabled={disabled}>
      <legend className="sr-only">Choose one participant</legend>
      {candidates.map((name) => {
        const isSelf = name === selfName
        const blocked = isSelf && !allowSelfVote
        const isSelected = selected === name
        return (
          <label
            key={name}
            className={cn(
              'relative flex cursor-pointer flex-col items-center gap-3 rounded-lg border bg-card p-6 text-center transition-colors',
              'has-focus-visible:ring-3 has-focus-visible:ring-ring/40',
              isSelected ? 'border-primary bg-accent' : 'hover:border-input',
              (blocked || disabled) && 'cursor-not-allowed opacity-60 hover:border-border',
            )}
          >
            <input
              type="radio"
              name="candidate"
              value={name}
              checked={isSelected}
              disabled={blocked || disabled}
              onChange={() => onSelect(name)}
              className="sr-only"
            />
            {isSelected && (
              <span className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-3" aria-hidden="true" />
              </span>
            )}
            <PlayerMark displayName={name} isSelf={isSelf} size="lg" />
            <span className="flex flex-col gap-0.5">
              <span className="font-medium">{name}</span>
              <span className="text-xs text-muted-foreground">
                {isSelf ? (blocked ? 'You cannot vote for yourself' : 'You') : 'Participant'}
              </span>
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}
