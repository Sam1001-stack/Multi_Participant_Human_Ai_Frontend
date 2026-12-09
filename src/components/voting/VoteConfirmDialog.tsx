import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface VoteConfirmDialogProps {
  open: boolean
  candidate: string | null
  round: number
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function VoteConfirmDialog({ open, candidate, round, onOpenChange, onConfirm }: VoteConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm your vote</AlertDialogTitle>
          <AlertDialogDescription>
            You are voting for <span className="font-medium text-foreground">{candidate}</span> as Decision Maker
            in round {round}. Votes cannot be changed after submission.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Go back</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Submit vote</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
