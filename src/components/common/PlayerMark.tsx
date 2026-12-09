import { playerInitial } from '@/lib/routes'
import { cn } from '@/lib/utils'

interface PlayerMarkProps {
  displayName: string
  isSelf?: boolean
  muted?: boolean
  size?: 'sm' | 'md' | 'lg'
}

/** Identical styling for every participant, so no visual cue hints at participant type. */
export function PlayerMark({ displayName, isSelf, muted, size = 'md' }: PlayerMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border font-mono font-medium',
        size === 'sm' && 'size-7 text-xs',
        size === 'md' && 'size-9 text-sm',
        size === 'lg' && 'size-12 text-base',
        muted
          ? 'border-dashed border-input bg-transparent text-muted-foreground'
          : isSelf
            ? 'border-primary/30 bg-accent text-accent-foreground'
            : 'border-border bg-secondary text-foreground',
      )}
    >
      {playerInitial(displayName)}
    </span>
  )
}
