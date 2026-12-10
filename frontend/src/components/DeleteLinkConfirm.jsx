import { useState } from 'react'
import { deleteLink } from '../services/api'

const button =
  'rounded-lg px-4 py-2 text-sm font-medium transition-opacity focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

// The body of the "Delete this link?" modal.
export default function DeleteLinkConfirm({ link, onDeleted, onCancel, onBusyChange = () => {} }) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)

  function setBusy(value) {
    setDeleting(value)
    onBusyChange(value)
  }

  async function handleDelete() {
    setBusy(true)
    setError(null)
    try {
      await deleteLink(link.id)
      setBusy(false)
      onDeleted(link.id)
    } catch (err) {
      setBusy(false)
      // 404: it was already deleted (e.g. in another tab), which is what the user wanted.
      if (err.status === 404) onDeleted(link.id)
      else setError(err.message)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="break-words font-medium">{link.title || link.url}</p>
        <p className="mt-1 text-sm text-muted">This cannot be undone.</p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-primary">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={deleting}
          className={`${button} border border-muted/40 bg-surface hover:border-primary hover:text-primary`}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className={`${button} bg-primary text-surface hover:opacity-90`}
        >
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </div>
  )
}
