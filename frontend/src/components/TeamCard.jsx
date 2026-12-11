import { Link } from 'react-router'
import AddMemberForm from './AddMemberForm'
import { textAction } from './styles'

// One team with its members. The owner gets Rename, Delete, Remove and Add member; other members get Leave.
export default function TeamCard({ team, currentUserId, onRename, onDelete, onLeave, onRemoveMember, onMemberAdded }) {
  const isOwner = team.owner_id === currentUserId
  const count = team.members.length

  return (
    <article aria-label={team.name} className="rounded-xl border border-muted/30 bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-semibold">{team.name}</h3>
          <p className="text-sm text-muted">
            {count} {count === 1 ? 'member' : 'members'}
          </p>
        </div>
        {isOwner && (
          <span className="shrink-0 rounded-full border border-primary/50 bg-primary/10 px-2.5 py-0.5 text-xs font-medium">
            Owner
          </span>
        )}
      </div>

      <ul aria-label={`Members of ${team.name}`} className="mt-3 flex flex-col divide-y divide-muted/15">
        {team.members.map((member) => {
          const labels = [member.id === team.owner_id && 'owner', member.id === currentUserId && 'you'].filter(Boolean)
          return (
            <li key={member.id} className="flex items-center justify-between gap-3 py-1.5">
              <span className="min-w-0 text-sm">
                <span className="break-all">{member.email}</span>
                {labels.length > 0 && (
                  <span className="ml-2 whitespace-nowrap text-xs text-muted">{labels.join(' · ')}</span>
                )}
              </span>
              {isOwner && member.id !== currentUserId && (
                <button
                  type="button"
                  onClick={() => onRemoveMember(team, member)}
                  aria-label={`Remove ${member.email}`}
                  className={`${textAction} shrink-0`}
                >
                  Remove
                </button>
              )}
            </li>
          )
        })}
      </ul>

      {isOwner && (
        <div className="mt-3">
          <AddMemberForm team={team} onAdded={(member) => onMemberAdded(team, member)} />
        </div>
      )}

      <div className="mt-2 flex justify-end gap-1">
        <Link to={`/teams/${team.id}`} aria-label={`Links of ${team.name}`} className={textAction}>
          Links
        </Link>
        {isOwner ? (
          <>
            <button type="button" onClick={() => onRename(team)} aria-label={`Rename ${team.name}`} className={textAction}>
              Rename
            </button>
            <button type="button" onClick={() => onDelete(team)} aria-label={`Delete ${team.name}`} className={textAction}>
              Delete
            </button>
          </>
        ) : (
          <button type="button" onClick={() => onLeave(team)} aria-label={`Leave ${team.name}`} className={textAction}>
            Leave
          </button>
        )}
      </div>
    </article>
  )
}
