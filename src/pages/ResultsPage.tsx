import { Loader2 } from 'lucide-react'
import { LoadingScreen } from '@/components/common/StateScreens'
import { PageHeading } from '@/components/common/PageHeading'
import { RoundIndicator } from '@/components/experiment/RoundIndicator'
import { FinalSummary } from '@/components/results/FinalSummary'
import { RoundResultCard } from '@/components/results/RoundResultCard'
import { useExperiment } from '@/hooks/useExperiment'

export function ResultsPage() {
  const { session, identity, results } = useExperiment()
  if (!session || !identity) return null
  if (!results) return <LoadingScreen label="Loading results…" />
  // The completion event can arrive before the refetched results that carry the final Decision Maker.
  if (session.status === 'completed' && !results.completed) {
    return <LoadingScreen label="Loading final results…" />
  }

  const completed = results.completed
  const rounds = [...results.rounds].sort((a, b) => a.round - b.round)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 py-6 md:py-10">
      <div className="flex flex-col gap-3">
        <RoundIndicator round={session.current_round} total={session.total_rounds} />
        <PageHeading
          title={completed ? 'Experiment complete' : `Round ${session.current_round} results`}
          description={
            completed
              ? 'Here is how the group voted across both rounds.'
              : 'These are the votes from this round. The next discussion round will begin shortly.'
          }
        />
      </div>

      {completed && <FinalSummary decisionMaker={results.final_decision_maker} selfName={identity.displayName} />}

      <div className="flex flex-col gap-4">
        {(completed ? rounds : rounds.slice(-1)).map((result) => (
          <RoundResultCard key={result.round} result={result} selfName={identity.displayName} />
        ))}
      </div>

      {!completed && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Waiting for the next round to start…
        </p>
      )}
    </div>
  )
}
