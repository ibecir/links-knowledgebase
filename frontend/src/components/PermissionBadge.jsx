// The caller's permission on a link that someone else owns (see specs/tech-stack.md).
const STYLES = {
  view: 'border-info/50 bg-info/10',
  edit: 'border-success/50 bg-success/10',
}

export default function PermissionBadge({ permission }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium text-ink ${STYLES[permission] ?? 'border-muted/40 bg-muted/10'}`}
    >
      {permission}
    </span>
  )
}
