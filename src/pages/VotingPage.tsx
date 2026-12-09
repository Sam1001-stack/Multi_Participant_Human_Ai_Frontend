import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { PageHeading } from '@/components/common/PageHeading'
import { RoundIndicator } from '@/components/experiment/RoundIndicator'
import { Button } from '@/components/ui/button'
import { CandidateOptions } from '@/components/voting/CandidateOptions'
import { VoteConfirmDialog } from '@/components/voting/VoteConfirmDialog'
import { VoteSubmitted } from '@/components/voting/VoteSubmitted'
import { useExperiment } from '@/hooks/useExperiment'

export function VotingPage() {
  const { session, identity, votedRounds, voteProgress, submitVote } = useExperiment()
  const [selected, setSelected] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!session || !identity) return null

  const round = session.current_round
  const hasVoted = votedRounds.includes(round)
  const candidates = [...session.participants.map((p) => p.display_name)].sort()
  const progress = voteProgress?.round === round ? voteProgress : null

  async function confirmVote() {
    if (!selected) return
    setConfirmOpen(false)
    setSubmitting(true)
    setError(null)
    const outcome = await submitVote(selected)
    if (!outcome.ok) setError(outcome.message)
    setSubmitting(false)
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 py-6 md:py-10">
      <div className="flex flex-col gap-3">
        <RoundIndicator round={round} total={session.total_rounds} />
        <PageHeading
          title="Cast Your Vote"
          description="Select the participant you think should be elected as the Decision Maker for the subsequent experiment. Your vote is private."
        />
      </div>

      {hasVoted ? (
        <VoteSubmitted progress={progress} />
      ) : (
        <div className="flex flex-col gap-6">
          <CandidateOptions
            candidates={candidates}
            selfName={identity.displayName}
            allowSelfVote={session.allow_self_vote ?? false}
            selected={selected}
            disabled={submitting}
            onSelect={setSelected}
          />
          {error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-card px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {selected ? `Selected: ${selected}` : 'No participant selected'}
            </p>
            <Button
              size="lg"
              className="h-11 px-6"
              disabled={!selected || submitting}
              onClick={() => setConfirmOpen(true)}
            >
              {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
              {submitting ? 'Submitting…' : 'Submit vote'}
            </Button>
          </div>
        </div>
      )}

      <VoteConfirmDialog
        open={confirmOpen}
        candidate={selected}
        round={round}
        onOpenChange={setConfirmOpen}
        onConfirm={confirmVote}
      />
    </div>
  )
}
