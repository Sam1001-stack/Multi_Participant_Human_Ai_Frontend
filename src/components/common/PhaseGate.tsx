import { CircleSlash } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { LoadingScreen, MessageScreen } from '@/components/common/StateScreens'
import { useExperiment } from '@/hooks/useExperiment'
import { routeForStatus, routes } from '@/lib/routes'

/**
 * Keeps the URL in sync with the backend's session status so participants
 * cannot navigate to a phase the server has not opened.
 */
export function PhaseGate({ children }: { children: ReactNode }) {
  const { identity, session, bootstrapping, fatal, leave, resync } = useExperiment()
  const { pathname } = useLocation()

  if (fatal) {
    return (
      <MessageScreen
        icon={<CircleSlash className="size-8 text-muted-foreground" aria-hidden="true" />}
        title={fatal.kind === 'expired' ? 'This session has expired' : 'Session not found'}
        description={`${fatal.message} You can join a new session from the start page.`}
        actionLabel="Return to start"
        onAction={leave}
      />
    )
  }

  if (!identity) {
    return pathname === routes.welcome ? children : <Navigate to={routes.welcome} replace />
  }

  if (!session) {
    return bootstrapping ? (
      <LoadingScreen label="Restoring your session…" />
    ) : (
      <MessageScreen
        title="Unable to load your session"
        description="We could not reach the experiment server. Check your connection and try again."
        actionLabel="Try again"
        onAction={() => void resync()}
        secondaryLabel="Leave session"
        onSecondary={leave}
      />
    )
  }

  const target = routeForStatus(session.status)
  if (pathname !== target) return <Navigate to={target} replace />

  return children
}
