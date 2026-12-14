import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { BottomNav } from './components/BottomNav'
import { InstallGuide } from './components/InstallGuide'
import { WardrobePage } from './pages/WardrobePage'
import { AddPage } from './pages/AddPage'
import { OutfitsPage } from './pages/OutfitsPage'
import { CalendarPage } from './pages/CalendarPage'

export function AppRoutes() {
  return (
    <div className="app">
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/dolap" replace />} />
          <Route path="/dolap" element={<WardrobePage />} />
          <Route path="/ekle" element={<AddPage />} />
          <Route path="/kombin" element={<OutfitsPage />} />
          <Route path="/takvim" element={<CalendarPage />} />
        </Routes>
      </main>
      <BottomNav />
      <InstallGuide />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppRoutes />
    </BrowserRouter>
  )
}
