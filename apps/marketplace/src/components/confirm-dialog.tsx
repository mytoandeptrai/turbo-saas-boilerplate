'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@workspace/ui/components/alert-dialog'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

export interface ConfirmAction {
  title: string
  description: string
  confirmLabel: string
  /** Replaces the default "Cancel" when that would be ambiguous */
  cancelLabel?: string
  /** Styles the confirm button as destructive */
  destructive?: boolean
  /** Runs the action; call `close` once it succeeds */
  onConfirm: (close: () => void) => void
}

/** Asks before a one-click action runs. Open while `action` is set. */
export function ConfirmDialog({
  action,
  pending = false,
  onClose,
}: Readonly<{ action: ConfirmAction | null; pending?: boolean; onClose: () => void }>) {
  const t = useTranslations('confirm')
  // Keep the last action rendered while the dialog animates out
  const [shown, setShown] = useState(action)
  if (action && action !== shown) setShown(action)

  return (
    <AlertDialog open={action !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{shown?.title}</AlertDialogTitle>
          <AlertDialogDescription>{shown?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>
            {shown?.cancelLabel ?? t('cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            variant={shown?.destructive ? 'destructive' : 'default'}
            disabled={pending}
            onClick={() => action?.onConfirm(onClose)}
          >
            {shown?.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
