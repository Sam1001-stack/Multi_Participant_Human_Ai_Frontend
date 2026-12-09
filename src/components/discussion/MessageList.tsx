import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/types/experiment'

const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
})

function formatTime(iso: string) {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : timeFormat.format(date)
}

interface MessageListProps {
  messages: ChatMessage[]
  selfName: string
}

export function MessageList({ messages, selfName }: MessageListProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const scroller = scrollerRef.current
    if (scroller) {
      scroller.scrollTop = scroller.scrollHeight
      return
    }
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [messages.length])

  return (
    <div
      ref={scrollerRef}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 md:px-4 md:py-4"
      role="log"
      aria-live="polite"
      aria-label="Discussion messages"
    >
      {messages.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No messages yet. Start the discussion when you are ready.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {messages.map((m) => {
            const isSelf = m.sender === selfName
            return (
              <li
                key={m.id}
                className={cn('flex w-full', isSelf ? 'justify-end' : 'justify-start')}
              >
                <div
                  className={cn(
                    'flex max-w-[85%] flex-col gap-1 rounded-2xl px-3 py-2 shadow-sm sm:max-w-[75%]',
                    isSelf
                      ? 'rounded-br-md bg-[#DCF8C6] text-[#111B21]'
                      : 'rounded-bl-md border bg-card text-foreground',
                  )}
                >
                  {!isSelf && (
                    <span className="text-xs font-semibold text-primary">{m.sender}</span>
                  )}
                  <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{m.message}</p>
                  <time
                    dateTime={m.timestamp}
                    className={cn(
                      'self-end font-mono text-[10px] leading-none',
                      isSelf ? 'text-[#667781]' : 'text-muted-foreground',
                    )}
                  >
                    {formatTime(m.timestamp)}
                  </time>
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
