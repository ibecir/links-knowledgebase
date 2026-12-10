import { useId, useState } from 'react'
import { createLink, updateLink } from '../services/api'

const MAX_URL_LENGTH = 2048
const MAX_TITLE_LENGTH = 500

// Trim, and add https:// when the user typed no scheme ("example.com/a").
// A URL that has another scheme ("ftp://…", "mailto:…") is kept, so urlError() rejects it.
// "localhost:3000" is a host and port, not a scheme.
export function prepareUrl(raw) {
  const url = raw.trim()
  if (!url) return ''
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) return url
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(url)) return url
  return `https://${url}`
}

// The API's rule (see specs/tech-stack.md): http(s), a host, no spaces, at most 2048 characters.
// Returns an error message, or null when the URL is fine.
export function urlError(url) {
  if (!url) return 'Enter a URL'
  if (url.length > MAX_URL_LENGTH) return `URL is too long (max ${MAX_URL_LENGTH} characters)`
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url) || !/^https?:\/\//i.test(url)) {
    return /^https?:/i.test(url) ? 'Enter a valid URL' : 'Use an http:// or https:// URL'
  }
  if (/\s/.test(url)) return 'Enter a valid URL'
  try {
    return new URL(url).hostname ? null : 'Enter a valid URL'
  } catch {
    return 'Enter a valid URL'
  }
}

function titleError(title) {
  return title.trim().length > MAX_TITLE_LENGTH ? `Title is too long (max ${MAX_TITLE_LENGTH} characters)` : null
}

const input =
  'w-full rounded-lg border border-muted/40 bg-surface px-3 py-2 text-base text-ink placeholder:text-muted/70 focus:border-primary focus:outline-hidden focus:ring-2 focus:ring-primary/30 disabled:opacity-60 aria-[invalid=true]:border-primary'
const button =
  'rounded-lg px-4 py-2 text-sm font-medium transition-opacity focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

// Adds a link, or edits `link` when it is given.
export default function LinkForm({ link = null, onSaved, onCancel, onSavingChange = () => {} }) {
  const [url, setUrl] = useState(link?.url ?? '')
  const [title, setTitle] = useState(link?.title ?? '')
  const [errors, setErrors] = useState({ url: null, title: null })
  const [saving, setSaving] = useState(false)
  const [apiError, setApiError] = useState(null)
  const id = useId()

  function setBusy(value) {
    setSaving(value)
    onSavingChange(value)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const preparedUrl = prepareUrl(url)
    const found = { url: urlError(preparedUrl), title: titleError(title) }
    setErrors(found)
    setApiError(null)
    if (found.url || found.title) return

    // Editing without a change: nothing to send.
    if (link && preparedUrl === link.url && (title.trim() || null) === (link.title ?? null)) {
      onSaved(link)
      return
    }

    setBusy(true)
    try {
      const saved = link
        ? await updateLink(link.id, { url: preparedUrl, title })
        : await createLink({ url: preparedUrl, title })
      setBusy(false)
      onSaved(saved)
    } catch (error) {
      setBusy(false)
      setApiError(error.message)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <fieldset disabled={saving} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-url`} className="text-sm font-medium">
            URL
          </label>
          <input
            id={`${id}-url`}
            type="url"
            name="url"
            inputMode="url"
            autoComplete="url"
            placeholder="example.com/article"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value)
              setErrors((e) => ({ ...e, url: null }))
            }}
            aria-invalid={errors.url ? 'true' : undefined}
            aria-describedby={errors.url ? `${id}-url-error` : undefined}
            className={input}
          />
          {errors.url && (
            <span id={`${id}-url-error`} className="text-sm text-primary">
              {errors.url}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-title`} className="text-sm font-medium">
            Title <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={`${id}-title`}
            type="text"
            name="title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
              setErrors((e) => ({ ...e, title: null }))
            }}
            aria-invalid={errors.title ? 'true' : undefined}
            aria-describedby={errors.title ? `${id}-title-error` : undefined}
            className={input}
          />
          {errors.title && (
            <span id={`${id}-title-error`} className="text-sm text-primary">
              {errors.title}
            </span>
          )}
        </div>
      </fieldset>

      {apiError && (
        <p role="alert" className="text-sm text-primary">
          {apiError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className={`${button} border border-muted/40 bg-surface hover:border-primary hover:text-primary`}
        >
          Cancel
        </button>
        <button type="submit" disabled={saving} className={`${button} bg-primary text-surface hover:opacity-90`}>
          {saving ? 'Saving…' : link ? 'Save changes' : 'Add link'}
        </button>
      </div>
    </form>
  )
}
