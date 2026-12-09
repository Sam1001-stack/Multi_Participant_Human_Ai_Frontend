import { PlayerMark } from '@/components/common/PlayerMark'

interface FinalSummaryProps {
  decisionMaker: string | null
  selfName: string
}

export function FinalSummary({ decisionMaker, selfName }: FinalSummaryProps) {
  return (
    <section
      aria-labelledby="final-title"
      className="flex flex-col items-center gap-4 rounded-lg border border-primary/30 bg-accent px-6 py-10 text-center"
    >
      <p id="final-title" className="font-mono text-xs font-medium uppercase tracking-wider text-accent-foreground">
        Final Decision Maker
      </p>
      {decisionMaker ? (
        <>
          <PlayerMark displayName={decisionMaker} isSelf={decisionMaker === selfName} size="lg" />
          <p className="text-2xl font-semibold text-balance">
            {decisionMaker}
            {decisionMaker === selfName && <span className="font-normal text-muted-foreground"> (you)</span>}
          </p>
        </>
      ) : (
        <p className="text-lg font-medium">No Decision Maker was selected</p>
      )}
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground text-pretty">
        Thank you for taking part. Your responses have been recorded. Use the button below to leave and return to the start page.
      </p>
    </section>
  )
}
