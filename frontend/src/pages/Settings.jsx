import { useEffect, useState } from 'react'
import { Eye, EyeOff, Check, Trash2, AlertCircle } from 'lucide-react'
import { getApiKeys, setApiKey, deleteApiKey, getProvidersStatus } from '../services/api'
import { useAppStore } from '../store'
import './Settings.css'

const PROVIDERS = [
  { id: 'openai', label: 'OpenAI', placeholder: 'sk-...', models: ['gpt-4o', 'o3-mini'] },
  { id: 'google', label: 'Google Gemini', placeholder: 'AIza...', models: ['gemini-2.5-pro', 'gemini-2.0-flash'] },
  { id: 'groq', label: 'Groq', placeholder: 'gsk_...', models: ['llama-3.3-70b-versatile', 'qwen3-32b', 'kimi-k2'] },
  { id: 'openrouter', label: 'OpenRouter', placeholder: 'sk-or-...', models: ['qwen3-coder', 'nemotron-120b', 'qwen3-235b'] },
]

export default function Settings() {
  const { addToast } = useAppStore()
  const [keys, setKeys] = useState({})
  const [inputs, setInputs] = useState({})
  const [show, setShow] = useState({})
  const [saving, setSaving] = useState({})
  const [status, setStatus] = useState({})

  const load = async () => {
    const existing = await getApiKeys()
    const map = {}
    existing.forEach(k => { map[k.provider] = k })
    setKeys(map)
  }

  useEffect(() => { load() }, [])

  const handleSave = async (provider) => {
    const val = inputs[provider]?.trim()
    if (!val) return
    setSaving(s => ({ ...s, [provider]: true }))
    try {
      await setApiKey(provider, val)
      addToast(`Clé ${provider} sauvegardée`, 'success')
      setInputs(i => ({ ...i, [provider]: '' }))
      load()
    } catch {
      addToast(`Erreur sauvegarde ${provider}`, 'error')
    } finally {
      setSaving(s => ({ ...s, [provider]: false }))
    }
  }

  const handleDelete = async (provider) => {
    if (!confirm(`Supprimer la clé ${provider} ?`)) return
    try {
      await deleteApiKey(provider)
      addToast(`Clé ${provider} supprimée`, 'success')
      load()
    } catch {
      addToast(`Erreur suppression`, 'error')
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Paramètres</h1>
        <p className="page-subtitle">Clés API — stockées localement, chiffrées, jamais transmises.</p>
      </div>

      <div className="settings-notice">
        <AlertCircle size={13} />
        <span>Vos clés API sont chiffrées avec Fernet (AES-128) et stockées uniquement sur votre machine. Elles ne quittent jamais votre backend local.</span>
      </div>

      <div className="providers-list">
        {PROVIDERS.map(p => {
          const active = !!keys[p.id]
          return (
            <div key={p.id} className={`provider-card ${active ? 'active' : ''}`}>
              <div className="provider-header">
                <div className="flex items-center gap-8">
                  <div className={`status-dot ${active ? 'status-complete' : 'status-pending'}`} />
                  <span className="provider-name">{p.label}</span>
                  {active && <span className="provider-active-badge">configuré</span>}
                </div>
                {active && (
                  <button className="btn btn-icon btn-sm" onClick={() => handleDelete(p.id)}>
                    <Trash2 size={12} />
                  </button>
                )}
              </div>

              <div className="provider-models">
                {p.models.map(m => <span key={m} className="tag">{m}</span>)}
              </div>

              <div className="provider-input-row">
                <div style={{ position: 'relative', flex: 1 }}>
                  <input
                    type={show[p.id] ? 'text' : 'password'}
                    placeholder={active ? '••••••••••••••••••••' : p.placeholder}
                    value={inputs[p.id] || ''}
                    onChange={e => setInputs(i => ({ ...i, [p.id]: e.target.value }))}
                    onKeyDown={e => e.key === 'Enter' && handleSave(p.id)}
                  />
                  <button
                    className="input-eye"
                    onClick={() => setShow(s => ({ ...s, [p.id]: !s[p.id] }))}
                  >
                    {show[p.id] ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => handleSave(p.id)}
                  disabled={!inputs[p.id]?.trim() || saving[p.id]}
                >
                  <Check size={12} />
                  {saving[p.id] ? '...' : 'Sauvegarder'}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="card" style={{ marginTop: 32 }}>
        <div className="section-label">Modèles disponibles — 10 modèles fixes</div>
        <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 14 }}>
          La sélection est fixe pour garantir la cohérence des datasets et l'historique de performance.
        </p>
        <div className="models-grid">
          {[
            { name: 'GPT-4o', provider: 'openai' },
            { name: 'O3 Mini', provider: 'openai' },
            { name: 'Gemini 2.5 Pro', provider: 'google' },
            { name: 'Gemini 2.0 Flash', provider: 'google' },
            { name: 'Llama 3.3 70B', provider: 'groq' },
            { name: 'Qwen3 32B', provider: 'groq' },
            { name: 'Kimi K2', provider: 'groq' },
            { name: 'Qwen3 Coder', provider: 'openrouter' },
            { name: 'Nemotron 49B', provider: 'openrouter' },
            { name: 'Qwen3 235B', provider: 'openrouter' },
          ].map(m => (
            <div key={m.name} className={`model-item ${keys[m.provider] ? 'available' : 'unavailable'}`}>
              <div className={`status-dot ${keys[m.provider] ? 'status-complete' : 'status-pending'}`} />
              <span className="model-item-name">{m.name}</span>
              <span className="model-item-provider">{m.provider}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
