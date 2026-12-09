import { Loader2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { InstructionList, ObjectiveNote } from '@/components/experiment/ExperimentInfo'
import { Button } from '@/components/ui/button'
import { config } from '@/config'
import { useExperiment } from '@/hooks/useExperiment'
import { api } from '@/services/api'

export function WelcomePage() {
  const { join } = useExperiment()
  const [sessionId, setSessionId] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [discussionRounds, setDiscussionRounds] = useState(2)
  const [roundDurationSeconds, setRoundDurationSeconds] = useState(60)

  useEffect(() => {
    let cancelled = false
    api
      .getPublicConfig()
      .then((publicConfig) => {
        if (cancelled) return
        setDiscussionRounds(publicConfig.discussion_rounds)
        setRoundDurationSeconds(publicConfig.round_duration_seconds)
      })
      .catch(() => {
        // Keep assessment defaults (~2 rounds, ~1 minute) if config is unreachable.
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!agreed || joining) return
    setJoining(true)
    setError(null)
    try {
      await join(sessionId.trim() || undefined)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join the experiment. Please try again.')
      setJoining(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 py-6 md:py-12">
      <div className="flex flex-col gap-3">
        <p className="font-mono text-xs font-medium uppercase tracking-wider text-primary">Welcome</p>
        <h1 className="text-3xl font-semibold text-balance md:text-4xl">Group Decision Experiment</h1>
        <p className="leading-relaxed text-muted-foreground text-pretty">
          In this study you will discuss with two other participants and vote on who should take a leading role.
          Participation is anonymous; you will only be identified by a player label.
        </p>
      </div>

      <ObjectiveNote />

      <section aria-labelledby="how-heading" className="flex flex-col gap-4 rounded-lg border bg-card p-5 md:p-6">
        <h2 id="how-heading" className="text-sm font-semibold">
          How it works
        </h2>
        <InstructionList
          discussionRounds={discussionRounds}
          roundDurationSeconds={roundDurationSeconds}
        />
      </section>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {config.showSessionInput && (
          <div className="flex flex-col gap-2">
            <label htmlFor="session-id" className="text-sm font-medium">
              Session ID <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <input
              id="session-id"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              placeholder="Leave empty to be assigned automatically"
              autoComplete="off"
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
            />
          </div>
        )}

        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-1 size-4 accent-primary"
          />
          <span>I have read the instructions and agree to take part in this study.</span>
        </label>

        {error && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-card px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" disabled={!agreed || joining} className="h-11 self-start px-6">
          {joining && <Loader2 className="animate-spin" aria-hidden="true" />}
          {joining ? 'Joining…' : 'Join experiment'}
        </Button>
      </form>
    </div>
  )
}
