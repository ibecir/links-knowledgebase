import StatusBadge from './StatusBadge'

function hostOf(url) {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

const dateFormat = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

const action =
  'rounded-md px-2 py-1 text-sm font-medium text-muted transition-colors hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary'

// onEdit / onDelete are optional: the buttons only show when they are given.
export default function LinkCard({ link, onEdit, onDelete }) {
  const created = new Date(link.created_at)
  const name = link.title || link.url

  return (
    <article className="rounded-xl border border-muted/30 bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="min-w-0 break-words font-medium text-info hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {name}
        </a>
        <div className="shrink-0">
          <StatusBadge status={link.status} />
        </div>
      </div>

      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-muted">
        <span className="min-w-0 truncate">{hostOf(link.url)}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={link.created_at}>{dateFormat.format(created)}</time>
      </p>

      {(onEdit || onDelete) && (
        <div className="mt-2 flex justify-end gap-1">
          {onEdit && (
            <button type="button" onClick={() => onEdit(link)} aria-label={`Edit ${name}`} className={action}>
              Edit
            </button>
          )}
          {onDelete && (
            <button type="button" onClick={() => onDelete(link)} aria-label={`Delete ${name}`} className={action}>
              Delete
            </button>
          )}
        </div>
      )}
    </article>
  )
}
