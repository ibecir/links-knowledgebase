import { useState } from 'react'
import { primaryButton, secondaryButton } from './styles'

// The body of a confirmation modal: a message, Cancel and one action button.
// `action` is an async function. A 404 counts as done: what the user wanted gone is gone.
export default function ConfirmAction({
  children,
  confirmLabel,
  busyLabel,
  action,
  onDone,
  onCancel,
  onBusyChange = () => {},
}) {
  const [busy, setBusyState] = useState(false)
  const [error, setError] = useState(null)

  function setBusy(value) {
    setBusyState(value)
    onBusyChange(value)
  }

  async function handleConfirm() {
    setBusy(true)
    setError(null)
    try {
      await action()
      setBusy(false)
      onDone()
    } catch (err) {
      setBusy(false)
      if (err.status === 404) onDone()
      else setError(err.message)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>{children}</div>

      {error && (
        <p role="alert" className="text-sm text-primary">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} disabled={busy} className={secondaryButton}>
          Cancel
        </button>
        <button type="button" onClick={handleConfirm} disabled={busy} className={primaryButton}>
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </div>
  )
}
