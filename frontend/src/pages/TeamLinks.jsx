import { Link, useParams } from 'react-router'
import { primaryButton } from '../components/styles'
import { useTeams } from '../hooks/useTeams'
import Links from './Links'

const back = (
  <Link
    to="/teams"
    className="self-start rounded-md text-sm font-medium text-muted hover:text-primary focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
  >
    ← Teams
  </Link>
)

function Panel({ children }) {
  return <div className="rounded-xl border border-muted/30 bg-surface p-4 shadow-sm sm:p-6">{children}</div>
}

// The links shared with one team (/teams/:teamId). The team list gives its name and proves membership.
export default function TeamLinks() {
  const { teamId } = useParams()
  const { teams, status, error, retry } = useTeams()
  const team = teams.find((t) => String(t.id) === teamId)

  if (status === 'ready' && team) {
    return <Links key={team.id} scope="team" teamId={team.id} heading={`${team.name} · links`} before={back} />
  }

  return (
    <section className="flex flex-col gap-4">
      {back}
      <Panel>
        {status === 'loading' && (
          <p role="status" className="text-muted">
            Loading the team…
          </p>
        )}
        {status === 'error' && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <div>
              <p className="font-medium">Could not load the team</p>
              <p className="text-sm text-muted">{error.message}</p>
            </div>
            <button type="button" onClick={retry} className={primaryButton}>
              Retry
            </button>
          </div>
        )}
        {status === 'ready' && (
          <>
            <p className="font-medium">Team not found.</p>
            <p className="mt-1 text-sm text-muted">It may have been deleted, or you are no longer a member.</p>
          </>
        )}
      </Panel>
    </section>
  )
}
