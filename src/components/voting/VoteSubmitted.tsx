import { CheckCircle2, Loader2 } from 'lucide-react'

interface VoteSubmittedProps {
  progress: { votesCast: number; total: number } | null
}

export function VoteSubmitted({ progress }: VoteSubmittedProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border bg-card px-6 py-12 text-center" role="status">
      <CheckCircle2 className="size-8 text-primary" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Vote submitted</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Your vote is recorded and kept private. Results will appear once all votes are in.
        </p>
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        {progress ? `${progress.votesCast} of ${progress.total} votes received` : 'Waiting for other participants'}
      </div>
    </div>
  )
}
