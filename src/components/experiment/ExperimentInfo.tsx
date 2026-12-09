import { Target } from 'lucide-react'

export const OBJECTIVE =
  'Discuss and decide which of the three participants should be elected as the Decision Maker for a subsequent experiment.'

export function ObjectiveNote() {
  return (
    <div className="flex gap-3 rounded-lg border border-primary/20 bg-accent px-4 py-3">
      <Target className="mt-0.5 size-4 shrink-0 text-accent-foreground" aria-hidden="true" />
      <p className="text-sm leading-relaxed text-accent-foreground">
        <span className="font-medium">Objective. </span>
        {OBJECTIVE}
      </p>
    </div>
  )
}

export interface InstructionListProps {
  discussionRounds?: number
  roundDurationSeconds?: number
}

function formatDuration(seconds: number): string {
  if (seconds >= 60 && seconds % 60 === 0) {
    const minutes = seconds / 60
    return minutes === 1 ? 'about 1 minute' : `about ${minutes} minutes`
  }
  if (seconds >= 60) {
    const minutes = Math.round(seconds / 60)
    return minutes === 1 ? 'about 1 minute' : `about ${minutes} minutes`
  }
  return `about ${seconds} seconds`
}

export function InstructionList({
  discussionRounds = 2,
  roundDurationSeconds = 60,
}: InstructionListProps) {
  const steps = [
    'You will be grouped with two other participants. Everyone appears only as Player A, B, or C.',
    `There are ${discussionRounds} rounds. Each round starts with a timed group discussion of ${formatDuration(roundDurationSeconds)}.`,
    'After each discussion, cast one private vote for the participant you think should be the Decision Maker.',
    'Results are shown after each round. The outcome of the second round decides the final Decision Maker.',
  ]

  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step, index) => (
        <li key={step} className="flex gap-3 text-sm leading-relaxed">
          <span className="font-mono text-xs leading-6 text-muted-foreground" aria-hidden="true">
            {index + 1}.
          </span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  )
}
