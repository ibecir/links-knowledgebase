// Colors per status (see specs/tech-stack.md). Phase 21 adds processing, ready and failed.
const STYLES = {
  pending: { pill: 'border-accent/60 bg-accent/15', dot: 'bg-accent' },
}
const NEUTRAL = { pill: 'border-muted/40 bg-muted/10', dot: 'bg-muted' }

export default function StatusBadge({ status }) {
  const style = STYLES[status] ?? NEUTRAL
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium text-ink ${style.pill}`}
    >
      <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden="true" />
      {status}
    </span>
  )
}
