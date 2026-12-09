import { useEffect, useRef } from 'react'
import { PlayerMark } from '@/components/common/PlayerMark'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/types/experiment'

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })

function formatTime(iso: string) {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : timeFormat.format(date)
}

interface MessageListProps {
  messages: ChatMessage[]
  selfName: string
}

export function MessageList({ messages, selfName }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  return (
    <div
      className="flex-1 overflow-y-auto px-3 py-3 md:p-5"
      role="log"
      aria-live="polite"
      aria-label="Discussion messages"
    >
      {messages.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No messages yet. Start the discussion when you are ready.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {messages.map((m) => {
            const isSelf = m.sender === selfName
            return (
              <li key={m.id} className="flex gap-3">
                <PlayerMark displayName={m.sender} isSelf={isSelf} size="sm" />
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex items-baseline gap-2">
                    <span className={cn('text-sm font-medium', isSelf && 'text-accent-foreground')}>
                      {m.sender}
                      {isSelf && <span className="font-normal text-muted-foreground"> (you)</span>}
                    </span>
                    <time dateTime={m.timestamp} className="font-mono text-xs text-muted-foreground">
                      {formatTime(m.timestamp)}
                    </time>
                  </div>
                  <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{m.message}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <div ref={endRef} />
    </div>
  )
}
