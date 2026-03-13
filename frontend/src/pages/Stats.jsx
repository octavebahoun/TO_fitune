import { useEffect, useState } from 'react'
import { getStatsOverview } from '../services/api'
import { useAppStore } from '../store'
import { ScoreRadar } from '../components/charts/ScoreCharts'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, Legend
} from 'recharts'
import './Stats.css'

export default function Stats() {
  const { addToast } = useAppStore()
  const [stats, setStats] = useState(null)

  useEffect(() => {
    getStatsOverview().then(setStats).catch(() => addToast('Erreur chargement stats', 'error'))
  }, [])

  if (!stats) return <div className="loading-row">Chargement...</div>

  const { model_stats, dataset_total, dataset_by_domain, top_model } = stats

  const radarData = model_stats.slice(0, 5).map(m => ({
    model_id: m.model_id,
    model_name: m.model_name,
    judge_score: {
      visual: m.avg_visual,
      code: m.avg_code,
      security: m.avg_security,
      logic: m.avg_logic,
    }
  }))

  const barData = model_stats.map(m => ({
    name: m.model_name.split(' ').slice(0, 2).join(' '),
    Visuel: m.avg_visual ?? 0,
    Code: m.avg_code ?? 0,
    Sécurité: m.avg_security ?? 0,
    Logique: m.avg_logic ?? 0,
  }))

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Statistiques</h1>
        <p className="page-subtitle">Performance des modèles sur l'ensemble des sessions.</p>
      </div>

      {/* Summary */}
      <div className="stats-summary">
        <div className="stats-kpi">
          <span className="stats-kpi-label">Entrées dataset</span>
          <span className="stats-kpi-value">{dataset_total}</span>
        </div>
        <div className="stats-kpi">
          <span className="stats-kpi-label">Modèles actifs</span>
          <span className="stats-kpi-value">{model_stats.length}</span>
        </div>
        <div className="stats-kpi">
          <span className="stats-kpi-label">Meilleur modèle</span>
          <span className="stats-kpi-value mono" style={{ fontSize: 14 }}>{top_model ?? '—'}</span>
        </div>
      </div>

      {/* Radar */}
      {radarData.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="section-label">Radar — Scores moyens par axe</div>
          <ScoreRadar outputs={radarData} />
        </div>
      )}

      {/* Bar chart per axis */}
      {barData.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="section-label">Détail par axe</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" />
              <XAxis dataKey="name" tick={{ fill: '#666', fontSize: 10 }} />
              <YAxis domain={[0, 10]} tick={{ fill: '#666', fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: '#111', border: '1px solid #2a2a2a', borderRadius: 4, fontSize: 11 }}
                labelStyle={{ color: '#e8e8e8' }}
                itemStyle={{ color: '#aaa' }}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: '#888' }} />
              <Bar dataKey="Visuel" fill="#e8e8e8" maxBarSize={24} radius={[2, 2, 0, 0]} />
              <Bar dataKey="Code" fill="#aaaaaa" maxBarSize={24} radius={[2, 2, 0, 0]} />
              <Bar dataKey="Sécurité" fill="#666666" maxBarSize={24} radius={[2, 2, 0, 0]} />
              <Bar dataKey="Logique" fill="#333333" maxBarSize={24} radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Dataset by domain */}
      {dataset_by_domain && Object.keys(dataset_by_domain).length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="section-label">Dataset par domaine</div>
          <div className="domain-stats">
            {Object.entries(dataset_by_domain).map(([domain, count]) => (
              <div key={domain} className="domain-stat-row">
                <span className="domain-stat-name">{domain.replace(/_/g, ' ')}</span>
                <div className="domain-stat-bar-track">
                  <div
                    className="domain-stat-bar-fill"
                    style={{ width: `${(count / dataset_total) * 100}%` }}
                  />
                </div>
                <span className="domain-stat-count mono">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Model table */}
      <div className="section-label">Tableau des modèles</div>
      <div className="model-table-wrap">
        <table className="model-table">
          <thead>
            <tr>
              <th>Modèle</th>
              <th>Provider</th>
              <th>Générations</th>
              <th>Visuel</th>
              <th>Code</th>
              <th>Sécurité</th>
              <th>Logique</th>
              <th>Moyenne</th>
              <th>Acceptés</th>
              <th>Rejetés</th>
            </tr>
          </thead>
          <tbody>
            {model_stats.map(m => (
              <tr key={m.model_id}>
                <td className="model-table-name">{m.model_name}</td>
                <td className="mono" style={{ color: 'var(--text-3)', fontSize: 11 }}>{m.provider}</td>
                <td className="mono">{m.total}</td>
                <td className="mono">{m.avg_visual?.toFixed(1) ?? '—'}</td>
                <td className="mono">{m.avg_code?.toFixed(1) ?? '—'}</td>
                <td className="mono">{m.avg_security?.toFixed(1) ?? '—'}</td>
                <td className="mono">{m.avg_logic?.toFixed(1) ?? '—'}</td>
                <td>
                  <span className={`score-badge ${
                    m.avg_overall >= 7.5 ? 'score-high' :
                    m.avg_overall >= 5 ? 'score-mid' : 'score-low'
                  }`}>
                    {m.avg_overall?.toFixed(1) ?? '—'}
                  </span>
                </td>
                <td style={{ color: '#4a9c69', fontFamily: 'var(--mono)', fontSize: 12 }}>{m.accepted}</td>
                <td style={{ color: '#9c4a4a', fontFamily: 'var(--mono)', fontSize: 12 }}>{m.rejected}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
