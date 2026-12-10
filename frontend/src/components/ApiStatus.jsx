import { useHealth } from '../hooks/useHealth'

const MARKERS = {
  loading: 'bg-muted',
  ok: 'bg-success',
  error: 'bg-primary',
}

const LABELS = {
  loading: 'Checking API…',
  ok: 'API connected',
  error: 'API unreachable',
}

export default function ApiStatus() {
  const { status, error, retry } = useHealth()

  return (
    <section className="rounded-xl border border-muted/30 bg-surface p-4 shadow-sm sm:p-6" aria-live="polite">
      <div className="flex items-center gap-3">
        <span className={`h-3 w-3 shrink-0 rounded-full ${MARKERS[status]}`} aria-hidden="true" />
        <p className="font-medium">{LABELS[status]}</p>
      </div>

      {status === 'error' && (
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">{error.message}</p>
          <button
            type="button"
            onClick={retry}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Retry
          </button>
        </div>
      )}
    </section>
  )
}
