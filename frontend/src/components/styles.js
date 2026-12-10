// Tailwind class strings shared by the forms, cards and dialogs.
export const button =
  'rounded-lg px-4 py-2 text-sm font-medium transition-opacity focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'
export const primaryButton = `${button} bg-primary text-surface hover:opacity-90`
export const secondaryButton = `${button} border border-muted/40 bg-surface hover:border-primary hover:text-primary`
export const input =
  'w-full rounded-lg border border-muted/40 bg-surface px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-primary focus:outline-hidden focus:ring-2 focus:ring-primary/30 disabled:opacity-60 aria-[invalid=true]:border-primary'
export const textAction =
  'rounded-md px-2 py-1 text-sm font-medium text-muted transition-colors hover:text-primary focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60'
