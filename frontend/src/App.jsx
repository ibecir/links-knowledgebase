import { NavLink, Navigate, Route, Routes, useNavigate } from 'react-router'
import { useUserStore } from './context/userStore'
import Links from './pages/Links'
import SignIn from './pages/SignIn'
import TeamLinks from './pages/TeamLinks'
import Teams from './pages/Teams'

const navLink = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary ${
    isActive ? 'bg-primary/10 text-primary' : 'text-muted hover:text-primary'
  }`

function Nav() {
  return (
    <nav aria-label="Main" className="border-b border-muted/20 bg-surface">
      <div className="mx-auto flex max-w-2xl gap-1 px-2 py-2 sm:px-4">
        <NavLink to="/" end className={navLink}>
          My links
        </NavLink>
        <NavLink to="/shared" className={navLink}>
          Shared with me
        </NavLink>
        <NavLink to="/teams" className={navLink}>
          Teams
        </NavLink>
      </div>
    </nav>
  )
}

function Header() {
  const user = useUserStore((state) => state.user)
  const signOut = useUserStore((state) => state.signOut)
  const navigate = useNavigate()

  function switchUser() {
    signOut()
    navigate('/signin', { replace: true })
  }

  return (
    <header className="border-b border-muted/20 bg-surface">
      {/* Phones: the app name and Switch user on one row, the full email on its own row below.
          From sm up: name · email · Switch user on one row (order-* moves the email between them). */}
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-4 sm:flex-nowrap sm:px-6">
        <h1 className="shrink-0 text-xl font-semibold sm:text-2xl">
          <span className="text-primary">Link</span> Manager
        </h1>

        {user && (
          <>
            <p
              className="order-last basis-full break-all text-sm text-muted sm:order-none sm:ml-auto sm:min-w-0 sm:basis-auto sm:truncate"
              title={user.email}
            >
              <span className="sm:hidden">Signed in as </span>
              <span>{user.email}</span>
            </p>
            <button
              type="button"
              onClick={switchUser}
              className="shrink-0 rounded-lg border border-muted/40 px-3 py-1.5 text-sm font-medium transition-colors hover:border-primary hover:text-primary focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Switch user
            </button>
          </>
        )}
      </div>
    </header>
  )
}

export default function App() {
  const signedIn = useUserStore((state) => Boolean(state.token))

  return (
    <div className="min-h-screen">
      <Header />
      {signedIn && <Nav />}

      <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
        <Routes>
          <Route path="/signin" element={signedIn ? <Navigate to="/" replace /> : <SignIn />} />
          <Route path="/" element={signedIn ? <Links key="mine" /> : <Navigate to="/signin" replace />} />
          <Route
            path="/shared"
            element={signedIn ? <Links key="shared" scope="shared" /> : <Navigate to="/signin" replace />}
          />
          <Route path="/teams" element={signedIn ? <Teams /> : <Navigate to="/signin" replace />} />
          <Route path="/teams/:teamId" element={signedIn ? <TeamLinks /> : <Navigate to="/signin" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}
