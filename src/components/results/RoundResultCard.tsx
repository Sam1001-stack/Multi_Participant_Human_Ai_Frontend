import { Award } from 'lucide-react'
import { VoteDistribution } from '@/components/results/VoteDistribution'
import type { RoundResult } from '@/types/experiment'

interface RoundResultCardProps {
  result: RoundResult
  selfName: string
}

export function RoundResultCard({ result, selfName }: RoundResultCardProps) {
  return (
    <section className="flex flex-col gap-5 rounded-lg border bg-card p-5 md:p-6" aria-labelledby={`round-${result.round}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`round-${result.round}-title`} className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Round {result.round}
        </h2>
        <span className="inline-flex items-center gap-1.5 text-sm">
          <Award className="size-4 text-primary" aria-hidden="true" />
          Selected: <span className="font-medium">{result.decision_maker ?? 'No decision'}</span>
        </span>
      </div>
      <VoteDistribution result={result} selfName={selfName} />
    </section>
  )
}
