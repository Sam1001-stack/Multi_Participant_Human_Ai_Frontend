import { AlertCircle, RefreshCw, WifiOff, X } from 'lucide-react'
import { useExperiment } from '@/hooks/useExperiment'

export function StatusBanners() {
  const { connection, notice, dismissNotice, identity } = useExperiment()
  const showConnection = identity && (connection === 'reconnecting' || connection === 'closed')

  if (!showConnection && !notice) return null

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 pt-4 md:px-6">
      {showConnection && (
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
              ? 'Connection lost. Reconnecting to the experiment server…'
              : 'Disconnected from the experiment server.'}
          </span>
        </div>
      )}
      {notice && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-lg border border-destructive/30 bg-card px-4 py-3 text-sm"
        >
          <AlertCircle className="size-4 shrink-0 text-destructive" aria-hidden="true" />
          <span className="flex-1">{notice}</span>
          <button
            type="button"
            onClick={dismissNotice}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Dismiss message"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
