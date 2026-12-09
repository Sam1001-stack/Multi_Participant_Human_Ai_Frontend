import { Copy, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { PageHeading } from '@/components/common/PageHeading'
import { ObjectiveNote } from '@/components/experiment/ExperimentInfo'
import { ParticipantSlots } from '@/components/experiment/ParticipantSlots'
import { Button } from '@/components/ui/button'
import { useExperiment } from '@/hooks/useExperiment'

export function WaitingRoomPage() {
  const { session, identity } = useExperiment()
  const [copied, setCopied] = useState(false)
  if (!session || !identity) return null

  // Waiting-room progress is human-slot based so AI allocation stays invisible.
  const joined = session.human_slots_filled
  const required = session.human_slots_required
  const sessionId = identity.sessionId

  async function copySessionId() {
    try {
      await navigator.clipboard.writeText(sessionId)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 py-6 md:py-10">
      <PageHeading
        eyebrow="Waiting room"
        title="Waiting for participants"
        description="The experiment begins automatically once everyone has joined. Please keep this window open."
      />

      <div className="flex flex-col gap-3 rounded-lg border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Session ID</p>
          <p className="truncate font-mono text-sm" title={sessionId}>
            {sessionId}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => void copySessionId()}>
          <Copy className="size-3.5" aria-hidden="true" />
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between text-sm" role="status" aria-live="polite">
          <span className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {joined < required ? 'Waiting for participants' : 'Starting experiment…'}
          </span>
          <span className="font-mono tabular-nums">
            {joined} / {required} joined
          </span>
        </div>
        <ParticipantSlots participants={session.participants} selfName={identity.displayName} />
      </div>

      <ObjectiveNote />
    </div>
  )
}
