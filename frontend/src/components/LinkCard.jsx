import PermissionBadge from './PermissionBadge'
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
  'rounded-md px-2 py-1 text-sm font-medium text-muted transition-colors hover:text-primary focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary'

// onEdit / onDelete / onShare are optional. Each button also needs the caller's permission:
// Edit for "edit" or "owner"; Delete and Share for "owner" only. The server enforces the same rules.
export default function LinkCard({ link, onEdit, onDelete, onShare }) {
  const created = new Date(link.created_at)
  const name = link.title || link.url
  const isOwner = link.permission === 'owner'
  const canEdit = isOwner || link.permission === 'edit'
  const actions = [
    canEdit && onEdit && { label: 'Edit', run: onEdit },
    isOwner && onShare && { label: 'Share', run: onShare },
    isOwner && onDelete && { label: 'Delete', run: onDelete },
  ].filter(Boolean)

  return (
    <article className="rounded-xl border border-muted/30 bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="min-w-0 break-words font-medium text-info hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {name}
        </a>
        <div className="flex shrink-0 flex-wrap justify-end gap-1">
          {!isOwner && <PermissionBadge permission={link.permission} />}
          <StatusBadge status={link.status} />
        </div>
      </div>

      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-muted">
        <span className="min-w-0 truncate">{hostOf(link.url)}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={link.created_at}>{dateFormat.format(created)}</time>
      </p>

      {!isOwner && link.owner_email && (
        <p className="mt-1 truncate text-sm text-muted" title={link.owner_email}>
          Shared by {link.owner_email}
        </p>
      )}

      {actions.length > 0 && (
        <div className="mt-2 flex justify-end gap-1">
          {actions.map(({ label, run }) => (
            <button key={label} type="button" onClick={() => run(link)} aria-label={`${label} ${name}`} className={action}>
              {label}
            </button>
          ))}
        </div>
      )}
    </article>
  )
}
