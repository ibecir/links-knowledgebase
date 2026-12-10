import StatusBadge from './StatusBadge'

function hostOf(url) {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

const dateFormat = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

export default function LinkCard({ link }) {
  const created = new Date(link.created_at)

  return (
    <article className="rounded-xl border border-muted/30 bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="min-w-0 break-words font-medium text-info hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {link.title || link.url}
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
    </article>
  )
}
