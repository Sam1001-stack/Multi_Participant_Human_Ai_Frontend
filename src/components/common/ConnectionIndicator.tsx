import { cn } from '@/lib/utils'
import type { ConnectionStatus } from '@/types/experiment'

const LABELS: Record<ConnectionStatus, string> = {
  idle: 'Offline',
  connecting: 'Connecting',
  open: 'Connected',
  reconnecting: 'Reconnecting',
  closed: 'Disconnected',
}

export function ConnectionIndicator({ status }: { status: ConnectionStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted-foreground" role="status">
      <span
        aria-hidden="true"
        className={cn(
          'size-2 rounded-full',
          status === 'open' && 'bg-primary',
          (status === 'connecting' || status === 'reconnecting') && 'animate-pulse bg-muted-foreground',
          (status === 'closed' || status === 'idle') && 'bg-destructive',
        )}
      />
      {LABELS[status]}
    </span>
  )
}
