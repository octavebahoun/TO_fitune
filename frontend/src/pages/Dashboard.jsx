import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Zap, Database, BarChart2, Plus } from 'lucide-react'
import { getStatsOverview, getSessions, getDatasetStats } from '../services/api'
import { useAppStore } from '../store'
import './Dashboard.css'

export default function Dashboard() {
  const navigate = useNavigate()
  const { addToast } = useAppStore()
  const [stats, setStats] = useState(null)
  const [sessions, setSessions] = useState([])
  const [dsStats, setDsStats] = useState(null)

  useEffect(() => {
    Promise.all([getStatsOverview(), getSessions(), getDatasetStats()])
      .then(([s, se, ds]) => { setStats(s); setSessions(se); setDsStats(ds) })
      .catch(() => addToast('Erreur chargement stats', 'error'))
  }, [])

  const recentSessions = sessions.slice(0, 5)

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dataset Studio</h1>
        <p className="page-subtitle">Construisez vos datasets de fine-tuning pour modèles IA spécialisés design.</p>
      </div>

      {/* Quick stats */}
      <div className="dash-stats">
        <div className="dash-stat">
          <span className="dash-stat-label">Sessions</span>
          <span className="dash-stat-value">{sessions.length}</span>
        </div>
        <div className="dash-stat">
          <span className="dash-stat-label">Entrées dataset</span>
          <span className="dash-stat-value">{dsStats?.total ?? '—'}</span>
        </div>
        <div className="dash-stat">
          <span className="dash-stat-label">Modèle top</span>
          <span className="dash-stat-value mono" style={{ fontSize: 13 }}>
            {stats?.top_model ?? '—'}
          </span>
        </div>
        <div className="dash-stat">
          <span className="dash-stat-label">Générations totales</span>
          <span className="dash-stat-value">{stats?.model_stats?.reduce((a, m) => a + m.total, 0) ?? '—'}</span>
        </div>
      </div>

      {/* Quick actions */}
      <div className="section-label">Actions rapides</div>
      <div className="dash-actions">
        <button className="dash-action" onClick={() => navigate('/sessions/new')}>
          <Plus size={16} strokeWidth={1.5} />
          <span>Nouvelle session</span>
        </button>
        <button className="dash-action" onClick={() => navigate('/dataset')}>
          <Database size={16} strokeWidth={1.5} />
          <span>Voir le dataset</span>
        </button>
        <button className="dash-action" onClick={() => navigate('/stats')}>
          <BarChart2 size={16} strokeWidth={1.5} />
          <span>Statistiques</span>
        </button>
      </div>

      {/* Domain breakdown */}
      {dsStats?.by_domain && Object.keys(dsStats.by_domain).length > 0 && (
        <>
          <div className="section-label" style={{ marginTop: 32 }}>Dataset par domaine</div>
          <div className="domain-breakdown">
            {Object.entries(dsStats.by_domain).map(([domain, count]) => (
              <div key={domain} className="domain-bar-row">
                <span className="domain-bar-label">{domain.replace('_', ' ')}</span>
                <div className="domain-bar-track">
                  <div
                    className="domain-bar-fill"
                    style={{ width: `${Math.min(100, (count / dsStats.total) * 100)}%` }}
                  />
                </div>
                <span className="domain-bar-count">{count}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Recent sessions */}
      {recentSessions.length > 0 && (
        <>
          <div className="section-label" style={{ marginTop: 32 }}>Sessions récentes</div>
          <div className="recent-sessions">
            {recentSessions.map(s => (
              <div key={s.id} className="recent-session" onClick={() => navigate(`/sessions/${s.id}`)}>
                <div className="flex items-center gap-8">
                  <div className={`status-dot status-${s.status}`} />
                  <span className="session-name">{s.name}</span>
                  <span className="provider-badge">{s.domain.replace('_', ' ')}</span>
                </div>
                <span className="session-date">{new Date(s.created_at).toLocaleDateString('fr')}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
