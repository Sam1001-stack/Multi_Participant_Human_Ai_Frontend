import { useCallback, useEffect, useRef, useState } from 'react'
import { ExperimentSocket } from '@/services/websocket'
import type { ClientEvent, ConnectionStatus, ServerEvent } from '@/types/experiment'

interface Options {
  sessionId: string | null
  participantId: string | null
  enabled: boolean
  onEvent: (event: ServerEvent) => void
  /** Called after a dropped connection is re-established, to resync state. */
  onReconnect?: () => void
}

export function useWebSocket({ sessionId, participantId, enabled, onEvent, onReconnect }: Options) {
  const [status, setStatus] = useState<ConnectionStatus>('idle')
  const socketRef = useRef<ExperimentSocket | null>(null)
  const onEventRef = useRef(onEvent)
  const onReconnectRef = useRef(onReconnect)
  onEventRef.current = onEvent
  onReconnectRef.current = onReconnect

  useEffect(() => {
    if (!enabled || !sessionId || !participantId) return

    const socket = new ExperimentSocket(sessionId, participantId)
    socketRef.current = socket
    let previous: ConnectionStatus = 'idle'

    const offStatus = socket.onStatus((next) => {
      if (next === 'open' && previous === 'reconnecting') onReconnectRef.current?.()
      previous = next
      setStatus(next)
    })
    const offEvent = socket.onEvent((event) => onEventRef.current(event))
    socket.connect()

    return () => {
      offStatus()
      offEvent()
      socket.disconnect()
      socketRef.current = null
      setStatus('idle')
    }
  }, [enabled, sessionId, participantId])

  const send = useCallback((event: ClientEvent) => socketRef.current?.send(event) ?? false, [])

  return { status, send }
}
