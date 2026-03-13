import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Sidebar from './components/layout/Sidebar'
import Toast from './components/ui/Toast'
import Dashboard from './pages/Dashboard'
import Sessions from './pages/Sessions'
import SessionDetail from './pages/SessionDetail'
import Dataset from './pages/Dataset'
import Templates from './pages/Templates'
import Stats from './pages/Stats'
import Export from './pages/Export'
import Settings from './pages/Settings'
import { useAppStore } from './store'
import './App.css'

export default function App() {
  const { navCollapsed } = useAppStore()

  return (
    <BrowserRouter>
      <div className="layout">
        <Sidebar />
        <main className={`main-content ${navCollapsed ? 'nav-collapsed' : ''}`}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/sessions" element={<Sessions />} />
            <Route path="/sessions/new" element={<Sessions />} />
            <Route path="/sessions/:id" element={<SessionDetail />} />
            <Route path="/dataset" element={<Dataset />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/export" element={<Export />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
        <Toast />
      </div>
    </BrowserRouter>
  )
}
