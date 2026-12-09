import { ConnectionIndicator } from '@/components/common/ConnectionIndicator'
import { PlayerMark } from '@/components/common/PlayerMark'
import { useExperiment } from '@/hooks/useExperiment'

export function AppHeader() {
  const { identity, connection, session } = useExperiment()

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">Group Decision Experiment</span>
          <span className="hidden text-xs text-muted-foreground sm:block">
            {identity
              ? `Session ${identity.sessionId.slice(0, 8)}… · anonymous participation`
              : 'Research study · anonymous participation'}
          </span>
        </div>
        {identity && (
          <div className="flex items-center gap-4">
            {session && (
              <span className="hidden font-mono text-xs text-muted-foreground md:inline">
                {session.status === 'waiting'
                  ? `${session.human_slots_filled}/${session.human_slots_required}`
                  : `${session.participants.length}/${session.required_participants}`}
              </span>
            )}
            <ConnectionIndicator status={connection} />
            <div className="flex items-center gap-2 border-l pl-4">
              <PlayerMark displayName={identity.displayName} isSelf size="sm" />
              <span className="whitespace-nowrap text-sm">
                <span className="sr-only">You are </span>
                <span className="font-medium">{identity.displayName}</span>
                <span className="text-muted-foreground"> (you)</span>
              </span>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
