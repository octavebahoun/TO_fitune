import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, Archive, ChevronRight } from 'lucide-react'
import { getSessions, createSession, deleteSession, archiveSession, getDomains } from '../services/api'
import { useAppStore } from '../store'
import './Sessions.css'

const JUDGES = [
  { id: 'gpt-4o', provider: 'openai', label: 'GPT-4o (OpenAI)' },
  { id: 'gemini-2.5-pro', provider: 'google', label: 'Gemini 2.5 Pro (Google)' },
  { id: 'llama-3.3-70b-versatile', provider: 'groq', label: 'Llama 3.3 70B (Groq)' },
]

export default function Sessions() {
  const navigate = useNavigate()
  const { addToast } = useAppStore()
  const [sessions, setSessions] = useState([])
  const [domains, setDomains] = useState([])
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', domain: '', judge_model: 'gpt-4o', judge_provider: 'openai' })

  const load = () => getSessions().then(setSessions).catch(() => addToast('Erreur chargement', 'error'))

  useEffect(() => {
    load()
    getDomains().then(setDomains)
  }, [])

  const handleCreate = async () => {
    if (!form.name || !form.domain) return addToast('Nom et domaine requis', 'error')
    try {
      const s = await createSession(form)
      addToast('Session créée', 'success')
      setCreating(false)
      setForm({ name: '', domain: '', judge_model: 'gpt-4o', judge_provider: 'openai' })
      navigate(`/sessions/${s.id}`)
    } catch {
      addToast('Erreur création', 'error')
    }
  }

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    if (!confirm('Supprimer cette session ?')) return
    await deleteSession(id)
    addToast('Session supprimée', 'success')
    load()
  }

  const handleArchive = async (e, id) => {
    e.stopPropagation()
    await archiveSession(id)
    addToast('Archivée', 'success')
    load()
  }

  const handleJudgeChange = (val) => {
    const j = JUDGES.find(j => j.id === val)
    if (j) setForm(f => ({ ...f, judge_model: j.id, judge_provider: j.provider }))
  }

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexDirection: 'row' }}>
        <div>
          <h1 className="page-title">Sessions</h1>
          <p className="page-subtitle">Chaque session est un cycle de génération par domaine.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreating(c => !c)}>
          <Plus size={13} />
          Nouvelle session
        </button>
      </div>

      {creating && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="section-label">Créer une session</div>
          <div className="create-form">
            <div className="form-group">
              <label>Nom</label>
              <input
                placeholder="Ex: Motion Design — Round 1"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label>Domaine</label>
              <select value={form.domain} onChange={e => setForm(f => ({ ...f, domain: e.target.value }))}>
                <option value="">Sélectionner...</option>
                {domains.map(d => (
                  <option key={d.id} value={d.id}>{d.icon} {d.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Modèle juge</label>
              <select value={form.judge_model} onChange={e => handleJudgeChange(e.target.value)}>
                {JUDGES.map(j => (
                  <option key={j.id} value={j.id}>{j.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-8" style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={handleCreate}>Créer</button>
            <button className="btn btn-ghost" onClick={() => setCreating(false)}>Annuler</button>
          </div>
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="empty-state">
          <Plus size={32} />
          <p>Aucune session. Créez-en une pour commencer.</p>
        </div>
      ) : (
        <div className="sessions-list">
          {sessions.map(s => (
            <div key={s.id} className="session-row" onClick={() => navigate(`/sessions/${s.id}`)}>
              <div className="session-row-left">
                <div className={`status-dot status-${s.status}`} />
                <div>
                  <div className="session-row-name">{s.name}</div>
                  <div className="session-row-meta">
                    {s.domain.replace('_', ' ')} · Juge : {s.judge_model}
                  </div>
                </div>
              </div>
              <div className="session-row-right">
                <span className="session-row-date">{new Date(s.created_at).toLocaleDateString('fr')}</span>
                <button className="btn btn-icon btn-sm" onClick={e => handleArchive(e, s.id)} title="Archiver">
                  <Archive size={12} />
                </button>
                <button className="btn btn-icon btn-sm" onClick={e => handleDelete(e, s.id)} title="Supprimer">
                  <Trash2 size={12} />
                </button>
                <ChevronRight size={14} style={{ color: 'var(--text-3)' }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
