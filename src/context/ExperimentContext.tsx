import { createContext, useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { config } from '@/config'
import { experimentReducer, initialState, type ExperimentState } from '@/context/experimentReducer'
import { useWebSocket } from '@/hooks/useWebSocket'
import { clearBrowserStorage } from '@/lib/clear-browser-storage'
import { clearIdentity, loadIdentity, saveIdentity } from '@/lib/identity-storage'
import { api, ApiError } from '@/services/api'
import type { ConnectionStatus, ServerEvent } from '@/types/experiment'

export type VoteOutcome = { ok: true } | { ok: false; message: string }

export interface ExperimentContextValue extends ExperimentState {
  connection: ConnectionStatus
  join: (sessionId?: string) => Promise<void>
  sendMessage: (text: string) => boolean
  submitVote: (votedFor: string) => Promise<VoteOutcome>
  resync: () => Promise<void>
  leave: () => void
  dismissNotice: () => void
}

export const ExperimentContext = createContext<ExperimentContextValue | null>(null)

function describeError(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}

export function ExperimentProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(experimentReducer, initialState, (base) => ({
    ...base,
    identity: loadIdentity(),
    bootstrapping: loadIdentity() !== null,
  }))
  const votingRef = useRef(false)
  const sendingRef = useRef(false)
  const { identity } = state

  const handleApiFailure = useCallback((error: unknown) => {
    if (error instanceof ApiError && (error.kind === 'not_found' || error.kind === 'expired')) {
      dispatch({ type: 'fatal', kind: error.kind, message: error.message })
    } else {
      dispatch({ type: 'notice', message: describeError(error) })
    }
  }, [])

  const refreshParticipants = useCallback(
    async (sessionId: string) => {
      try {
        const participants = await api.getParticipants(sessionId)
        dispatch({ type: 'participants_loaded', participants })
      } catch (error) {
        // Soft failure: session snapshot / WS remain the primary source of truth.
        if (error instanceof ApiError && (error.kind === 'not_found' || error.kind === 'expired')) {
          handleApiFailure(error)
        }
      }
    },
    [handleApiFailure],
  )

  const loadResults = useCallback(
    async (sessionId: string) => {
      try {
        dispatch({ type: 'results_loaded', results: await api.getResults(sessionId) })
      } catch (error) {
        handleApiFailure(error)
      }
    },
    [handleApiFailure],
  )

  const resync = useCallback(async () => {
    if (!identity) return
    dispatch({ type: 'bootstrap_started' })
    try {
      const session = await api.getSession(identity.sessionId, identity.participantId)
      dispatch({ type: 'session_loaded', session })
      await refreshParticipants(identity.sessionId)
      if (session.status === 'results' || session.status === 'completed') {
        await loadResults(identity.sessionId)
      }
    } catch (error) {
      handleApiFailure(error)
    } finally {
      dispatch({ type: 'bootstrap_finished' })
    }
  }, [identity, loadResults, refreshParticipants, handleApiFailure])

  // Restore backend-authoritative state for a participant who refreshed the page.
  const restoredFor = useRef<string | null>(null)
  useEffect(() => {
    if (!identity || restoredFor.current === identity.participantId) return
    restoredFor.current = identity.participantId
    void resync()
  }, [identity, resync])

  const onEvent = useCallback(
    (event: ServerEvent) => {
      dispatch({ type: 'server_event', event })
      if (!identity) return

      if (event.type === 'participant_joined' || event.type === 'waiting_room_update') {
        void refreshParticipants(identity.sessionId)
      }
      if (event.type === 'results_released' || event.type === 'experiment_completed') {
        void loadResults(identity.sessionId)
      }
    },
    [identity, loadResults, refreshParticipants],
  )

  const { status: connection, send } = useWebSocket({
    sessionId: identity?.sessionId ?? null,
    participantId: identity?.participantId ?? null,
    enabled: identity !== null && state.fatal === null,
    onEvent,
    onReconnect: resync,
  })

  const join = useCallback(async (sessionId?: string) => {
    const response = await api.join(sessionId ? { session_id: sessionId } : {})
    const next = {
      sessionId: response.session_id,
      participantId: response.participant_id,
      displayName: response.display_name,
    }
    saveIdentity(next)
    restoredFor.current = null
    dispatch({ type: 'identity_set', identity: next })
  }, [])

  const sendMessage = useCallback(
    (text: string) => {
      const message = text.trim()
      if (!message || !identity || state.session?.status !== 'discussion') return false
      if (sendingRef.current) return false

      if (config.useMock) {
        return send({ type: 'send_message', payload: { message } })
      }

      // Show the bubble immediately; WS/server echo replaces the local id when it arrives.
      const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      dispatch({
        type: 'server_event',
        event: {
          type: 'new_message',
          payload: {
            id: localId,
            sender: identity.displayName,
            message,
            timestamp: new Date().toISOString(),
          },
        },
      })

      // Real backend accepts discussion messages over REST and broadcasts via WebSocket.
      sendingRef.current = true
      void api
        .postMessage(identity.sessionId, identity.participantId, message)
        .catch((error) => {
          dispatch({ type: 'drop_message', id: localId })
          handleApiFailure(error)
        })
        .finally(() => {
          sendingRef.current = false
        })
      return true
    },
    [identity, state.session?.status, send, handleApiFailure],
  )

  const submitVote = useCallback(
    async (votedFor: string): Promise<VoteOutcome> => {
      const round = state.session?.current_round
      if (!identity || !round || state.session?.status !== 'voting') {
        return { ok: false, message: 'Voting is not open right now.' }
      }
      if (state.votedRounds.includes(round)) return { ok: true }
      if (votingRef.current) return { ok: false, message: 'Your vote is already being submitted.' }

      votingRef.current = true
      try {
        await api.submitVote(identity.sessionId, {
          participant_id: identity.participantId,
          round,
          voted_for: votedFor,
        })
        dispatch({ type: 'vote_recorded', round })
        return { ok: true }
      } catch (error) {
        if (error instanceof ApiError && error.kind === 'conflict') {
          dispatch({ type: 'vote_recorded', round })
          return { ok: true }
        }
        if (error instanceof ApiError && (error.kind === 'not_found' || error.kind === 'expired')) {
          handleApiFailure(error)
        }
        return { ok: false, message: describeError(error) }
      } finally {
        votingRef.current = false
      }
    },
    [identity, state.session?.current_round, state.session?.status, state.votedRounds, handleApiFailure],
  )

  const leave = useCallback(() => {
    clearIdentity()
    restoredFor.current = null
    votingRef.current = false
    sendingRef.current = false
    dispatch({ type: 'reset' })
    // Clear session/local/cache/IndexedDB so the next visit is a clean welcome state.
    void clearBrowserStorage()
  }, [])

  const dismissNotice = useCallback(() => dispatch({ type: 'notice', message: null }), [])

  const value = useMemo<ExperimentContextValue>(
    () => ({ ...state, connection, join, sendMessage, submitVote, resync, leave, dismissNotice }),
    [state, connection, join, sendMessage, submitVote, resync, leave, dismissNotice],
  )

  return <ExperimentContext.Provider value={value}>{children}</ExperimentContext.Provider>
}
