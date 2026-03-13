import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { getTemplates, createTemplate, deleteTemplate } from '../services/api'
import { useAppStore } from '../store'
import './Templates.css'

const DOMAINS = ['motion_design', 'hand_drawn', 'ux_ui']

export default function Templates() {
  const { addToast } = useAppStore()
  const [templates, setTemplates] = useState([])
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', domain: 'motion_design', content: '' })

  const load = () => getTemplates().then(setTemplates).catch(() => {})

  useEffect(() => { load() }, [])

  const handleCreate = async () => {
    if (!form.name || !form.content) return addToast('Nom et contenu requis', 'error')
    try {
      await createTemplate(form)
      addToast('Template créé', 'success')
      setForm({ name: '', domain: 'motion_design', content: '' })
      setCreating(false)
      load()
    } catch {
      addToast('Erreur', 'error')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Supprimer ce template ?')) return
    await deleteTemplate(id)
    addToast('Supprimé', 'success')
    load()
  }

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexDirection: 'row' }}>
        <div>
          <h1 className="page-title">Templates</h1>
          <p className="page-subtitle">Prompts réutilisables par domaine.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreating(c => !c)}>
          <Plus size={13} />
          Nouveau
        </button>
      </div>

      {creating && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="section-label">Créer un template</div>
          <div className="create-form" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 12 }}>
            <div className="form-group">
              <label>Nom</label>
              <input placeholder="Ex: Animation bouton hover" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Domaine</label>
              <select value={form.domain} onChange={e => setForm(f => ({ ...f, domain: e.target.value }))}>
                {DOMAINS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 12 }}>
            <label>Contenu du prompt</label>
            <textarea rows={5} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} placeholder="Rédigez votre prompt..." />
          </div>
          <div className="flex gap-8">
            <button className="btn btn-primary" onClick={handleCreate}>Créer</button>
            <button className="btn btn-ghost" onClick={() => setCreating(false)}>Annuler</button>
          </div>
        </div>
      )}

      {DOMAINS.map(domain => {
        const domainTemplates = templates.filter(t => t.domain === domain)
        if (domainTemplates.length === 0) return null
        return (
          <div key={domain} style={{ marginBottom: 32 }}>
            <div className="section-label">{domain.replace(/_/g, ' ')}</div>
            <div className="templates-list">
              {domainTemplates.map(t => (
                <div key={t.id} className="template-row">
                  <div className="template-row-info">
                    <span className="template-row-name">{t.name}</span>
                    <span className="template-row-content">{t.content.slice(0, 100)}...</span>
                  </div>
                  <div className="template-row-actions">
                    <span className="template-usage mono">{t.usage_count}×</span>
                    <button className="btn btn-icon btn-sm" onClick={() => handleDelete(t.id)}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {templates.length === 0 && !creating && (
        <div className="empty-state">
          <Plus size={32} />
          <p>Aucun template. Créez-en un ou sauvegardez depuis une session.</p>
        </div>
      )}
    </div>
  )
}
