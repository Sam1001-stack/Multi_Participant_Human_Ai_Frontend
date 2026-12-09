import { RefreshCw, WifiOff } from 'lucide-react'
import { CountdownTimer } from '@/components/discussion/CountdownTimer'
import { MessageInput } from '@/components/discussion/MessageInput'
import { MessageList } from '@/components/discussion/MessageList'
import { ParticipantList } from '@/components/discussion/ParticipantList'
import { OBJECTIVE } from '@/components/experiment/ExperimentInfo'
import { RoundIndicator } from '@/components/experiment/RoundIndicator'
import { useCountdown } from '@/hooks/useCountdown'
import { useExperiment } from '@/hooks/useExperiment'

export function DiscussionPage() {
  const {
    session,
    identity,
    messages,
    roundEndsAt,
    roundDurationSeconds,
    connection,
    sendMessage,
  } = useExperiment()
  const { elapsed } = useCountdown(roundEndsAt)
  if (!session || !identity) return null

  const closed = session.status !== 'discussion'
  const offline = connection !== 'open'
  const reconnecting = connection === 'reconnecting' || connection === 'closed'
  const disabled = closed || elapsed || offline
  const disabledReason = closed || elapsed
    ? 'The discussion has ended. Moving to voting…'
    : 'Reconnecting… messages are paused.'

  return (
    <div className="flex flex-col gap-3 py-3 md:gap-5 md:py-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-4">
        <div className="flex flex-col gap-1.5 md:gap-2">
          <RoundIndicator round={session.current_round} total={session.total_rounds} />
          <h1 className="text-xl font-semibold md:text-2xl">Group discussion</h1>
          <p className="hidden max-w-2xl text-sm leading-relaxed text-muted-foreground text-pretty md:block">
            {OBJECTIVE}
          </p>
          <details className="group text-sm md:hidden">
            <summary className="cursor-pointer text-muted-foreground marker:text-muted-foreground">
              View objective
            </summary>
            <p className="pt-1.5 leading-relaxed text-muted-foreground text-pretty">{OBJECTIVE}</p>
          </details>
        </div>
        <CountdownTimer
          endsAt={roundEndsAt}
          totalSeconds={roundDurationSeconds ?? 60}
          closed={closed}
        />
      </div>

      {reconnecting && !closed && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg border border-input bg-card px-4 py-3 text-sm"
        >
          {connection === 'reconnecting' ? (
            <RefreshCw className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
          ) : (
            <WifiOff className="size-4 text-destructive" aria-hidden="true" />
          )}
          <span>
            {connection === 'reconnecting'
              ? 'Connection interrupted. Reconnecting to the discussion…'
              : 'Disconnected from the discussion. Waiting to reconnect…'}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3 md:gap-5 lg:grid lg:grid-cols-[200px_1fr]">
        <aside className="rounded-lg border bg-card px-3 py-2.5 lg:p-4">
          <ParticipantList participants={session.participants} selfName={identity.displayName} />
        </aside>
        <section
          aria-label="Discussion"
          className="flex h-[calc(100dvh-21rem)] min-h-80 min-w-0 flex-col overflow-hidden rounded-lg border bg-[#E5DDD5] lg:h-[min(65vh,640px)]"
        >
          <MessageList messages={messages} selfName={identity.displayName} />
          <MessageInput disabled={disabled} disabledReason={disabledReason} onSend={sendMessage} />
        </section>
      </div>
    </div>
  )
}
