import type { SessionStatus } from '@/types/experiment'

export const routes = {
  welcome: '/',
  waiting: '/waiting',
  discussion: '/discussion',
  voting: '/voting',
  results: '/results',
} as const

/** The backend's session status alone decides which screen a participant sees. */
export function routeForStatus(status: SessionStatus): string {
  switch (status) {
    case 'waiting':
      return routes.waiting
    case 'discussion':
      return routes.discussion
    case 'voting':
      return routes.voting
    case 'results':
    case 'completed':
      return routes.results
    case 'expired':
      return routes.welcome
  }
}

export function playerInitial(displayName: string) {
  return displayName.trim().split(/\s+/).at(-1)?.charAt(0).toUpperCase() ?? '?'
}
