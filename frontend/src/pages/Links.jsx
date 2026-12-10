import { useState } from 'react'
import DeleteLinkConfirm from '../components/DeleteLinkConfirm'
import LinkCard from '../components/LinkCard'
import LinkForm from '../components/LinkForm'
import Modal from '../components/Modal'
import { useLinks } from '../hooks/useLinks'

const button =
  'rounded-lg px-4 py-2 text-sm font-medium transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

function Panel({ children }) {
  return <div className="rounded-xl border border-muted/30 bg-surface p-4 shadow-sm sm:p-6">{children}</div>
}

export default function Links() {
  const { links, status, error, hasMore, loadingMore, loadMoreError, retry, loadMore, addLink, replaceLink, removeLink } =
    useLinks()
  // Which modal is open: null, { type: 'add' }, { type: 'edit', link } or { type: 'delete', link }.
  const [dialog, setDialog] = useState(null)
  const [busy, setBusy] = useState(false)

  const openForm = () => setDialog({ type: 'add' })
  const openEdit = (link) => setDialog({ type: 'edit', link })
  const openDelete = (link) => setDialog({ type: 'delete', link })
  // Escape, the backdrop and Cancel do nothing while a request is in flight.
  const closeDialog = () => {
    if (!busy) setDialog(null)
  }
  function handleAdded(link) {
    addLink(link)
    setDialog(null)
  }
  function handleEdited(link) {
    replaceLink(link)
    setDialog(null)
  }
  function handleDeleted(id) {
    removeLink(id)
    setDialog(null)
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold sm:text-xl">My links</h2>
        <button type="button" onClick={openForm} className={`${button} bg-primary text-surface hover:opacity-90`}>
          Add link
        </button>
      </div>

      <Modal open={dialog?.type === 'add'} onClose={closeDialog} title="Add a link">
        <LinkForm onSaved={handleAdded} onCancel={closeDialog} onSavingChange={setBusy} />
      </Modal>

      <Modal open={dialog?.type === 'edit'} onClose={closeDialog} title="Edit link">
        <LinkForm link={dialog?.link} onSaved={handleEdited} onCancel={closeDialog} onSavingChange={setBusy} />
      </Modal>

      <Modal open={dialog?.type === 'delete'} onClose={closeDialog} title="Delete this link?">
        <DeleteLinkConfirm link={dialog?.link} onDeleted={handleDeleted} onCancel={closeDialog} onBusyChange={setBusy} />
      </Modal>

      {status === 'loading' && (
        <Panel>
          <p className="text-muted" role="status">
            Loading your links…
          </p>
        </Panel>
      )}

      {status === 'error' && (
        <Panel>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <div>
              <p className="font-medium">Could not load your links</p>
              <p className="text-sm text-muted">{error.message}</p>
            </div>
            <button type="button" onClick={retry} className={`${button} bg-primary text-surface hover:opacity-90`}>
              Retry
            </button>
          </div>
        </Panel>
      )}

      {status === 'ready' && links.length === 0 && (
        <Panel>
          <p className="font-medium">No links yet.</p>
          <p className="mt-1 text-sm text-muted">Links you save will appear here.</p>
          <button
            type="button"
            onClick={openForm}
            className={`${button} mt-4 border border-muted/40 bg-surface hover:border-primary hover:text-primary`}
          >
            Add your first link
          </button>
        </Panel>
      )}

      {status === 'ready' && links.length > 0 && (
        <>
          <ul className="flex flex-col gap-3">
            {links.map((link) => (
              <li key={link.id}>
                <LinkCard link={link} onEdit={openEdit} onDelete={openDelete} />
              </li>
            ))}
          </ul>

          {loadMoreError && (
            <p role="alert" className="text-sm text-primary">
              Could not load more links: {loadMoreError.message}
            </p>
          )}

          {hasMore && (
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className={`${button} self-center border border-muted/40 bg-surface hover:border-primary hover:text-primary`}
            >
              {loadingMore ? 'Loading…' : loadMoreError ? 'Try again' : 'Load more'}
            </button>
          )}
        </>
      )}
    </section>
  )
}
