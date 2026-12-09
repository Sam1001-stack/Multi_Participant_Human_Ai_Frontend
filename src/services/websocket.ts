import { config, endpoints } from '@/config'
import { mockTransportFactory } from '@/mocks/mockServer'
import { normalizeServerEvent } from '@/services/adapters'
import type { ClientEvent, ConnectionStatus, ServerEvent } from '@/types/experiment'

export interface Transport {
  send(data: string): void
  close(): void
}

export interface TransportHandlers {
  onOpen(): void
  onMessage(data: string): void
  onClose(code: number): void
}

export type TransportFactory = (url: string, handlers: TransportHandlers) => Transport

const nativeTransportFactory: TransportFactory = (url, handlers) => {
  const socket = new WebSocket(url)
  socket.onopen = () => handlers.onOpen()
  socket.onmessage = (event) => handlers.onMessage(String(event.data))
  socket.onclose = (event) => handlers.onClose(event.code)
  return {
    send: (data) => socket.send(data),
    close: () => socket.close(1000, 'client closed'),
  }
}

/** Close codes the backend may use to signal that reconnecting is pointless. */
const TERMINAL_CLOSE_CODES = new Set([1000, 4404, 4410])
const MAX_BACKOFF_MS = 10_000

type EventListener = (event: ServerEvent) => void
type StatusListener = (status: ConnectionStatus) => void

/**
 * Single connection per participant with automatic exponential-backoff reconnection.
 * Consumers subscribe to parsed server events and connection-status changes.
 */
export class ExperimentSocket {
  private transport: Transport | null = null
  private status: ConnectionStatus = 'idle'
  private attempts = 0
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private manuallyClosed = false
  private readonly eventListeners = new Set<EventListener>()
  private readonly statusListeners = new Set<StatusListener>()
  private readonly url: string
  private readonly factory: TransportFactory

  constructor(
    sessionId: string,
    participantId: string,
    factory: TransportFactory = config.useMock ? mockTransportFactory : nativeTransportFactory,
  ) {
    this.url = `${config.wsBaseUrl}${endpoints.socket(sessionId, participantId)}`
    this.factory = factory
  }

  connect() {
    this.manuallyClosed = false
    this.open()
  }

  disconnect() {
    this.manuallyClosed = true
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.transport?.close()
    this.transport = null
    this.setStatus('closed')
  }

  send(event: ClientEvent): boolean {
    if (this.status !== 'open' || !this.transport) return false
    this.transport.send(JSON.stringify(event))
    return true
  }

  onEvent(listener: EventListener) {
    this.eventListeners.add(listener)
    return () => this.eventListeners.delete(listener)
  }

  onStatus(listener: StatusListener) {
    this.statusListeners.add(listener)
    listener(this.status)
    return () => this.statusListeners.delete(listener)
  }

  private open() {
    this.setStatus(this.attempts === 0 ? 'connecting' : 'reconnecting')
    try {
      this.transport = this.factory(this.url, {
        onOpen: () => {
          this.attempts = 0
          this.setStatus('open')
        },
        onMessage: (data) => this.handleMessage(data),
        onClose: (code) => this.handleClose(code),
      })
    } catch {
      this.handleClose(1006)
    }
  }

  private handleMessage(data: string) {
    let parsed: unknown
    try {
      parsed = JSON.parse(data)
    } catch {
      return
    }
    const event = normalizeServerEvent(parsed)
    if (!event) return
    this.eventListeners.forEach((listener) => listener(event))
  }

  private handleClose(code: number) {
    this.transport = null
    if (this.manuallyClosed || TERMINAL_CLOSE_CODES.has(code)) {
      this.setStatus('closed')
      if (code === 4404 || code === 4410) {
        this.eventListeners.forEach((listener) => listener({ type: 'session_expired', payload: {} }))
      }
      return
    }
    this.attempts += 1
    this.setStatus('reconnecting')
    const delay = Math.min(MAX_BACKOFF_MS, 500 * 2 ** (this.attempts - 1))
    this.reconnectTimer = setTimeout(() => this.open(), delay)
  }

  private setStatus(status: ConnectionStatus) {
    if (this.status === status) return
    this.status = status
    this.statusListeners.forEach((listener) => listener(status))
  }
}
