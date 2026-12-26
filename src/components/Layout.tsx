import { Link, Outlet } from 'react-router'

export default function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-800/80 bg-slate-900/80 backdrop-blur pt-[env(safe-area-inset-top)]">
        <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="grid h-7 w-7 grid-cols-2 gap-0.5 rounded-md bg-slate-800 p-1">
              <span className="rounded-sm bg-red-500" />
              <span className="rounded-sm bg-blue-500" />
              <span className="rounded-sm bg-green-500" />
              <span className="rounded-sm bg-yellow-400" />
            </span>
            Casse-tête
          </Link>
          <div className="flex items-center gap-1">
            <Link to="/jeux" className="rounded-full px-3 py-1.5 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white">
              Jeux
            </Link>
            <Link to="/concours" className="rounded-full px-3 py-1.5 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white">
              Concours
            </Link>
            <Link to="/pass" className="rounded-full px-3 py-1.5 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white">
              Pass
            </Link>
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-6">
        <Outlet />
      </main>
    </div>
  )
}
