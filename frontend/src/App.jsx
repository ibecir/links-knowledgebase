import ApiStatus from './components/ApiStatus'

export default function App() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-muted/20 bg-surface">
        <div className="mx-auto max-w-2xl px-4 py-4 sm:px-6">
          <h1 className="text-xl font-semibold sm:text-2xl">
            <span className="text-primary">Link</span> Manager
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
        <ApiStatus />
      </main>
    </div>
  )
}
