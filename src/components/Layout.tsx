import { Link, Outlet } from 'react-router'

export default function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-slate-800 px-4 py-3">
        <nav className="mx-auto flex max-w-3xl items-center justify-between">
          <Link to="/" className="font-semibold tracking-tight">
            Casse-tête
          </Link>
          <Link to="/jeux" className="text-sm text-slate-300 hover:text-white">
            Jeux
          </Link>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
