import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import GamesPage from './pages/GamesPage'
import NotFoundPage from './pages/NotFoundPage'
import TaquinPage from './pages/TaquinPage'

const CubePage = lazy(() => import('./pages/CubePage'))

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="jeux" element={<GamesPage />} />
          <Route path="jeux/taquin" element={<TaquinPage />} />
          <Route
            path="jeux/rubik-3x3"
            element={
              <Suspense fallback={<p className="text-center text-slate-400">Chargement…</p>}>
                <CubePage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
