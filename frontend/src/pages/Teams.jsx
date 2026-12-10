import { useState } from 'react'
import ConfirmAction from '../components/ConfirmAction'
import Modal from '../components/Modal'
import TeamCard from '../components/TeamCard'
import TeamForm from '../components/TeamForm'
import { primaryButton, secondaryButton } from '../components/styles'
import { useUserStore } from '../context/userStore'
import { useTeams } from '../hooks/useTeams'
import { deleteTeam, removeTeamMember } from '../services/api'

function Panel({ children }) {
  return <div className="rounded-xl border border-muted/30 bg-surface p-4 shadow-sm sm:p-6">{children}</div>
}

function Subject({ name, note }) {
  return (
    <>
      <p className="break-words font-medium">{name}</p>
      <p className="mt-1 text-sm text-muted">{note}</p>
    </>
  )
}

export default function Teams() {
  const userId = useUserStore((state) => state.user?.id)
  const { teams, status, error, retry, addTeam, replaceTeam, removeTeam, addMember, removeMember } = useTeams()
  // Which modal is open: null, or { type: 'create' | 'rename' | 'delete' | 'leave' | 'remove', team, member }.
  const [dialog, setDialog] = useState(null)
  const [busy, setBusy] = useState(false)

  const open = (type, team = null, member = null) => setDialog({ type, team, member })
  // Escape, the backdrop and Cancel do nothing while a request is in flight.
  const closeDialog = () => {
    if (!busy) setDialog(null)
  }
  const done = (fn) => (value) => {
    fn(value)
    setDialog(null)
  }
  const team = dialog?.team
  const member = dialog?.member

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold sm:text-xl">Teams</h2>
        <button type="button" onClick={() => open('create')} className={primaryButton}>
          New team
        </button>
      </div>

      <Modal open={dialog?.type === 'create'} onClose={closeDialog} title="New team">
        <TeamForm onSaved={done(addTeam)} onCancel={closeDialog} onSavingChange={setBusy} />
      </Modal>

      <Modal open={dialog?.type === 'rename'} onClose={closeDialog} title="Rename team">
        <TeamForm team={team} onSaved={done(replaceTeam)} onCancel={closeDialog} onSavingChange={setBusy} />
      </Modal>

      <Modal open={dialog?.type === 'delete'} onClose={closeDialog} title="Delete this team?">
        <ConfirmAction
          confirmLabel="Delete"
          busyLabel="Deleting…"
          action={() => deleteTeam(team.id)}
          onDone={done(() => removeTeam(team.id))}
          onCancel={closeDialog}
          onBusyChange={setBusy}
        >
          <Subject name={team?.name} note="Every member loses access to it. This cannot be undone." />
        </ConfirmAction>
      </Modal>

      <Modal open={dialog?.type === 'leave'} onClose={closeDialog} title="Leave this team?">
        <ConfirmAction
          confirmLabel="Leave"
          busyLabel="Leaving…"
          action={() => removeTeamMember(team.id, userId)}
          onDone={done(() => removeTeam(team.id))}
          onCancel={closeDialog}
          onBusyChange={setBusy}
        >
          <Subject name={team?.name} note="Only the owner can add you back." />
        </ConfirmAction>
      </Modal>

      <Modal open={dialog?.type === 'remove'} onClose={closeDialog} title="Remove this member?">
        <ConfirmAction
          confirmLabel="Remove"
          busyLabel="Removing…"
          action={() => removeTeamMember(team.id, member.id)}
          onDone={done(() => removeMember(team.id, member.id))}
          onCancel={closeDialog}
          onBusyChange={setBusy}
        >
          <Subject name={member?.email} note={`They will no longer be a member of ${team?.name}.`} />
        </ConfirmAction>
      </Modal>

      {status === 'loading' && (
        <Panel>
          <p className="text-muted" role="status">
            Loading your teams…
          </p>
        </Panel>
      )}

      {status === 'error' && (
        <Panel>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <div>
              <p className="font-medium">Could not load your teams</p>
              <p className="text-sm text-muted">{error.message}</p>
            </div>
            <button type="button" onClick={retry} className={primaryButton}>
              Retry
            </button>
          </div>
        </Panel>
      )}

      {status === 'ready' && teams.length === 0 && (
        <Panel>
          <p className="font-medium">No teams yet.</p>
          <p className="mt-1 text-sm text-muted">Create a team, or ask a team owner to add you.</p>
          <button type="button" onClick={() => open('create')} className={`${secondaryButton} mt-4`}>
            Create your first team
          </button>
        </Panel>
      )}

      {status === 'ready' && teams.length > 0 && (
        <ul className="flex flex-col gap-3">
          {teams.map((t) => (
            <li key={t.id}>
              <TeamCard
                team={t}
                currentUserId={userId}
                onRename={(x) => open('rename', x)}
                onDelete={(x) => open('delete', x)}
                onLeave={(x) => open('leave', x)}
                onRemoveMember={(x, m) => open('remove', x, m)}
                onMemberAdded={(x, m) => addMember(x.id, m)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
