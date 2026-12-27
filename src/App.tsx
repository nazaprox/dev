import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import GamesPage from './pages/GamesPage'
import NotFoundPage from './pages/NotFoundPage'
import TaquinPage from './pages/TaquinPage'
import Game2048Page from './pages/Game2048Page'
import AnagramPage from './pages/AnagramPage'
import PongPage from './pages/PongPage'
import ClickerPage from './pages/ClickerPage'
import ClickSpeedPage from './pages/ClickSpeedPage'
import CyberFermePage from './pages/CyberFermePage'
import ConcoursPage from './pages/ConcoursPage'
import MemoryPage from './pages/MemoryPage'
import MastermindPage from './pages/MastermindPage'
import SimonPage from './pages/SimonPage'
import SudokuPage from './pages/SudokuPage'
import PassPage from './pages/PassPage'

const CubePage = lazy(() => import('./pages/CubePage'))

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="jeux" element={<GamesPage />} />
          <Route path="jeux/taquin" element={<TaquinPage />} />
          <Route path="jeux/2048" element={<Game2048Page />} />
          <Route path="jeux/anagramme" element={<AnagramPage />} />
          <Route path="jeux/pong" element={<PongPage />} />
          <Route path="jeux/clicker" element={<ClickerPage />} />
          <Route path="jeux/vitesse-clic" element={<ClickSpeedPage />} />
          <Route path="jeux/cyber-ferme" element={<CyberFermePage />} />
          <Route path="jeux/memory" element={<MemoryPage />} />
          <Route path="jeux/mastermind" element={<MastermindPage />} />
          <Route path="jeux/simon" element={<SimonPage />} />
          <Route path="jeux/sudoku" element={<SudokuPage />} />
          <Route path="concours" element={<ConcoursPage />} />
          <Route path="pass" element={<PassPage />} />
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
