import { useEffect, useState } from 'react'

/**
 * Renders the time left until a backend-provided deadline.
 * Purely presentational: reaching zero never ends a round; the backend's round_ended event does.
 */
export function useCountdown(endsAt: number | null) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (endsAt === null) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [endsAt])

  if (endsAt === null) return { remaining: null, elapsed: false }
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000))
  return { remaining, elapsed: remaining === 0 }
}

export function formatSeconds(total: number) {
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}
