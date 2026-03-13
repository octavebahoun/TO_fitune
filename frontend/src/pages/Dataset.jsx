import { useEffect, useState } from 'react'
import { getDatasetEntries, getDatasetStats } from '../services/api'
import { useAppStore } from '../store'
import { useNavigate } from 'react-router-dom'
import { FileDown } from 'lucide-react'
import './Dataset.css'

const DOMAINS = ['motion_design', 'hand_drawn', 'ux_ui']

export default function Dataset() {
  const { addToast } = useAppStore()
  const navigate = useNavigate()
  const [entries, setEntries] = useState([])
  const [stats, setStats] = useState(null)
  const [filter, setFilter] = useState({ domain: '', minScore: '' })
  const [expanded, setExpanded] = useState(null)

  const load = () => {
    const params = {}
    if (filter.domain) params.domain = filter.domain
    if (filter.minScore) params.min_score = parseFloat(filter.minScore)
    getDatasetEntries(params).then(setEntries).catch(() => addToast('Erreur', 'error'))
  }

  useEffect(() => { load() }, [filter])
  useEffect(() => { getDatasetStats().then(setStats) }, [])

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexDirection: 'row' }}>
        <div>
          <h1 className="page-title">Dataset</h1>
          <p className="page-subtitle">{entries.length} entrée{entries.length !== 1 ? 's' : ''} · Format fine-tuning</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/export')}>
          <FileDown size={12} />
          Exporter
        </button>
      </div>

      {/* Stats bar */}
      {stats && (
        <div className="dataset-stats-row">
          {DOMAINS.map(d => (
            <div key={d} className="ds-stat">
              <span className="ds-stat-label">{d.replace('_', ' ')}</span>
              <span className="ds-stat-val mono">{stats.by_domain?.[d] ?? 0}</span>
            </div>
          ))}
          <div className="ds-stat">
            <span className="ds-stat-label">Total</span>
            <span className="ds-stat-val mono">{stats.total}</span>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="dataset-filters">
        <select
          value={filter.domain}
          onChange={e => setFilter(f => ({ ...f, domain: e.target.value }))}
          style={{ width: 180 }}
        >
          <option value="">Tous les domaines</option>
          {DOMAINS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
        </select>
        <input
          type="number"
          placeholder="Score min (ex: 7)"
          min="0" max="10" step="0.5"
          value={filter.minScore}
          onChange={e => setFilter(f => ({ ...f, minScore: e.target.value }))}
          style={{ width: 180 }}
        />
      </div>

      {/* Entries */}
      {entries.length === 0 ? (
        <div className="empty-state">
          <p>Aucune entrée dans le dataset.</p>
          <p>Acceptez des sorties dans une session pour les ajouter.</p>
        </div>
      ) : (
        <div className="dataset-entries">
          {entries.map(e => (
            <div key={e.id} className="dataset-entry">
              <div
                className="dataset-entry-header"
                onClick={() => setExpanded(x => x === e.id ? null : e.id)}
              >
                <div className="flex items-center gap-8">
                  <span className="domain-tag">{e.domain.replace('_', ' ')}</span>
                  <span className="entry-model mono">{e.model_source}</span>
                  {e.scores?.average && (
                    <span className={`score-badge ${
                      e.scores.average >= 7.5 ? 'score-high' :
                      e.scores.average >= 5 ? 'score-mid' : 'score-low'
                    }`}>{e.scores.average.toFixed(1)}</span>
                  )}
                </div>
                <div className="flex items-center gap-8">
                  {e.tags?.slice(0, 3).map(t => <span key={t} className="tag">{t}</span>)}
                  <span className="entry-date mono">{new Date(e.created_at).toLocaleDateString('fr')}</span>
                </div>
              </div>

              <div className="entry-instruction">{e.instruction}</div>

              {expanded === e.id && (
                <div className="entry-expanded">
                  <div className="section-label">Output</div>
                  <pre>{e.output}</pre>
                  {e.scores && (
                    <div className="entry-scores">
                      {['visual', 'code', 'security', 'logic'].map(k => e.scores[k] != null && (
                        <div key={k} className="entry-score-item">
                          <span>{k}</span>
                          <span className="mono">{e.scores[k].toFixed(1)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
