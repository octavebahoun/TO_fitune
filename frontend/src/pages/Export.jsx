import { useState } from 'react'
import { FileDown, FileJson, FileText, Sheet } from 'lucide-react'
import { exportDataset, downloadBlob } from '../services/api'
import { useAppStore } from '../store'
import './Export.css'

const FORMATS = [
  { id: 'json', label: 'JSON', desc: 'Format maître — compatible Alpaca, ShareGPT, HuggingFace', icon: FileJson },
  { id: 'csv', label: 'CSV', desc: 'Tableau structuré — compatible Excel, Google Sheets', icon: Sheet },
  { id: 'excel', label: 'Excel', desc: 'Fichier .xlsx avec scores détaillés par colonne', icon: Sheet },
  { id: 'txt', label: 'TXT', desc: 'Format texte brut — lecture et audit manuel', icon: FileText },
]

const DOMAINS = [
  { id: '', label: 'Tous les domaines' },
  { id: 'motion_design', label: 'Motion Design' },
  { id: 'hand_drawn', label: 'Hand-drawn Sketch' },
  { id: 'ux_ui', label: 'UX/UI Design' },
]

export default function Export() {
  const { addToast } = useAppStore()
  const [format, setFormat] = useState('json')
  const [domain, setDomain] = useState('')
  const [minScore, setMinScore] = useState('')
  const [exporting, setExporting] = useState(false)

  const handleExport = async () => {
    setExporting(true)
    try {
      const blob = await exportDataset({
        format,
        domain: domain || undefined,
        min_score: minScore ? parseFloat(minScore) : undefined,
      })
      const ext = format === 'excel' ? 'xlsx' : format
      downloadBlob(blob, `dataset_${domain || 'all'}_${Date.now()}.${ext}`)
      addToast('Export téléchargé', 'success')
    } catch {
      addToast('Erreur export', 'error')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export</h1>
        <p className="page-subtitle">Exportez votre dataset en plusieurs formats pour le fine-tuning.</p>
      </div>

      <div className="export-layout">
        {/* Format selection */}
        <div>
          <div className="section-label">Format d'export</div>
          <div className="format-grid">
            {FORMATS.map(f => {
              const Icon = f.icon
              return (
                <div
                  key={f.id}
                  className={`format-card ${format === f.id ? 'selected' : ''}`}
                  onClick={() => setFormat(f.id)}
                >
                  <div className="flex items-center gap-8" style={{ marginBottom: 6 }}>
                    <Icon size={14} strokeWidth={1.5} />
                    <span className="format-label">{f.label}</span>
                    {format === f.id && <span className="format-check">✓</span>}
                  </div>
                  <p className="format-desc">{f.desc}</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="export-filters card">
          <div className="section-label">Filtres</div>
          <div className="form-group">
            <label>Domaine</label>
            <select value={domain} onChange={e => setDomain(e.target.value)}>
              {DOMAINS.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginTop: 12 }}>
            <label>Score minimum (0–10)</label>
            <input
              type="number"
              min="0" max="10" step="0.5"
              placeholder="Ex : 7.0"
              value={minScore}
              onChange={e => setMinScore(e.target.value)}
            />
          </div>

          <div className="export-info">
            <p>Le JSON est le format maître. CSV, Excel et TXT sont des vues dérivées.</p>
            <p>Format JSON compatible : <span className="mono">Alpaca · ShareGPT · HuggingFace datasets</span></p>
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 20, justifyContent: 'center' }}
            onClick={handleExport}
            disabled={exporting}
          >
            <FileDown size={13} />
            {exporting ? 'Export en cours...' : `Télécharger en ${format.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  )
}
