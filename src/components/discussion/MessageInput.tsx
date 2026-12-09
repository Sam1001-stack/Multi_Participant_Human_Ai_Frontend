import { SendHorizontal } from 'lucide-react'
import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'

const MAX_LENGTH = 500

interface MessageInputProps {
  disabled: boolean
  disabledReason?: string
  onSend: (text: string) => boolean
}

export function MessageInput({ disabled, disabledReason, onSend }: MessageInputProps) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  function submit() {
    if (disabled || !text.trim()) return
    if (onSend(text)) {
      setText('')
      setError(null)
    } else {
      setError('Message could not be sent. Waiting for the connection to recover.')
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    submit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey) return
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    submit()
  }

  return (
    <form onSubmit={handleSubmit} className="flex shrink-0 flex-col gap-2 border-t bg-card p-3 md:p-4">
      <div className="flex items-end gap-2">
        <label htmlFor="message" className="sr-only">
          Message
        </label>
        <textarea
          id="message"
          rows={1}
          value={text}
          maxLength={MAX_LENGTH}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={disabled ? disabledReason : 'Write a message…'}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60"
          aria-describedby="message-hint"
        />
        <Button type="submit" size="lg" disabled={disabled || !text.trim()} className="h-10 px-3 sm:px-4">
          <SendHorizontal aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Send</span>
        </Button>
      </div>
      <p
        id="message-hint"
        className={error || disabled ? 'text-xs text-muted-foreground' : 'hidden text-xs text-muted-foreground sm:block'}
        aria-live="polite"
      >
        {error ?? (disabled ? disabledReason : 'Press Enter to send, Shift + Enter for a new line.')}
      </p>
    </form>
  )
}
