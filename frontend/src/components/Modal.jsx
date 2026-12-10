import { useEffect, useId, useRef } from 'react'

// A modal on the native <dialog>: showModal() traps focus, makes the page behind inert,
// and the browser returns focus to the opener on close. The parent owns `open`.
export default function Modal({ open, onClose, title, children }) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    const isOpen = dialog.hasAttribute('open')
    if (open && !isOpen) dialog.showModal()
    if (!open && isOpen) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Escape: let the parent decide (it may be busy saving).
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The dialog itself is only the target when the click lands on the backdrop.
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border border-muted/30 bg-surface p-0 text-ink shadow-lg backdrop:bg-ink/40"
    >
      <div className="p-4 sm:p-6">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        {/* Children mount on each open, so forms start empty every time. */}
        {open && <div className="mt-4">{children}</div>}
      </div>
    </dialog>
  )
}
