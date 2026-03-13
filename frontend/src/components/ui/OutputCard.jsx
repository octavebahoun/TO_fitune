import { useState } from 'react'
import { CheckCircle, XCircle, Clock, Plus, ChevronDown, ChevronUp } from 'lucide-react'
import Preview from '../preview/Preview'
import { ScoreRadar } from '../charts/ScoreCharts'
import { manualEvaluate, addToDataset } from '../../services/api'
import { useAppStore } from '../../store'
import './OutputCard.css'

function ScoreCell({ label, judgeVal, manualVal }) {
  const val = manualVal ?? judgeVal
  const cls = !val ? '' : val >= 7.5 ? 'score-high' : val >= 5 ? 'score-mid' : 'score-low'
  return (
    <div className="score-cell">
      <span className="score-cell-label">{label}</span>
      <span className={`score-badge ${cls}`}>{val ? val.toFixed(1) : '—'}</span>
    </div>
  )
}

export default function OutputCard({ output, onUpdate }) {
  const { addToast } = useAppStore()
  const [expanded, setExpanded] = useState(false)
  const [manualScores, setManualScores] = useState({
    visual: output.manual_score?.visual ?? '',
    code: output.manual_score?.code ?? '',
    security: output.manual_score?.security ?? '',
    logic: output.manual_score?.logic ?? '',
  })
  const [notes, setNotes] = useState(output.manual_notes ?? '')
  const [saving, setSaving] = useState(false)
  const [adding, setAdding] = useState(false)

  const status = output.final_status
  const statusIcon = {
    accepted: <CheckCircle size={12} className="text-accept" />,
    rejected: <XCircle size={12} className="text-reject" />,
    modified: <CheckCircle size={12} className="text-review" />,
    pending: <Clock size={12} className="text-dim" />,
  }[status] || <Clock size={12} />

  const radarData = [{
    model_id: output.model_id,
    model_name: output.model_name,
    judge_score: {
      visual: manualScores.visual || output.judge_score?.visual,
      code: manualScores.code || output.judge_score?.code,
      security: manualScores.security || output.judge_score?.security,
      logic: manualScores.logic || output.judge_score?.logic,
    }
  }]

  const handleSaveManual = async (newStatus) => {
    setSaving(true)
    try {
      await manualEvaluate(output.id, {
        score_visual: manualScores.visual ? parseFloat(manualScores.visual) : undefined,
        score_code: manualScores.code ? parseFloat(manualScores.code) : undefined,
        score_security: manualScores.security ? parseFloat(manualScores.security) : undefined,
        score_logic: manualScores.logic ? parseFloat(manualScores.logic) : undefined,
        notes,
        final_status: newStatus,
      })
      addToast(`${output.model_name} — ${newStatus}`, 'success')
      onUpdate?.()
    } catch (e) {
      addToast('Erreur lors de la sauvegarde', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleAddToDataset = async () => {
    setAdding(true)
    try {
      await addToDataset(output.id)
      addToast(`Ajouté au dataset — ${output.model_name}`, 'success')
      onUpdate?.()
    } catch (e) {
      addToast('Erreur ajout dataset', 'error')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className={`output-card ${status}`}>
      <div className="output-card-header">
        <div className="output-card-title">
          <div className={`status-dot status-${status}`} />
          <span className="model-name">{output.model_name}</span>
          <span className="provider-badge">{output.provider}</span>
          {output.is_in_dataset && <span className="dataset-badge">dataset</span>}
        </div>
        <div className="output-card-actions">
          {!output.is_in_dataset && output.code && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={handleAddToDataset}
              disabled={adding}
            >
              <Plus size={11} />
              {adding ? 'Ajout...' : 'Dataset'}
            </button>
          )}
          <button
            className="btn btn-icon btn-sm"
            onClick={() => setExpanded(e => !e)}
          >
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>
      </div>

      {output.error && (
        <div className="output-error">
          <span>Erreur : {output.error}</span>
        </div>
      )}

      {!output.error && output.code && (
        <>
          {/* Scores row */}
          <div className="scores-row">
            <ScoreCell label="Visuel" judgeVal={output.judge_score?.visual} manualVal={manualScores.visual ? parseFloat(manualScores.visual) : undefined} />
            <ScoreCell label="Code" judgeVal={output.judge_score?.code} manualVal={manualScores.code ? parseFloat(manualScores.code) : undefined} />
            <ScoreCell label="Sécurité" judgeVal={output.judge_score?.security} manualVal={manualScores.security ? parseFloat(manualScores.security) : undefined} />
            <ScoreCell label="Logique" judgeVal={output.judge_score?.logic} manualVal={manualScores.logic ? parseFloat(manualScores.logic) : undefined} />
            {output.judge_average && (
              <div className="score-cell score-avg">
                <span className="score-cell-label">Moy.</span>
                <span className={`score-badge ${output.judge_average >= 7.5 ? 'score-high' : output.judge_average >= 5 ? 'score-mid' : 'score-low'}`}>
                  {output.judge_average.toFixed(1)}
                </span>
              </div>
            )}
          </div>

          {/* Preview */}
          <Preview code={output.code} language={output.language} modelName={output.model_name} />

          {/* Judge comments */}
          {output.judge_strengths && (
            <div className="judge-summary">
              <div className="judge-line">
                <span className="judge-label">✓</span>
                <span>{output.judge_strengths}</span>
              </div>
              <div className="judge-line">
                <span className="judge-label">✗</span>
                <span>{output.judge_weaknesses}</span>
              </div>
            </div>
          )}

          {/* Tags */}
          {output.judge_tags?.length > 0 && (
            <div className="tags-row">
              {output.judge_tags.map(t => <span key={t} className="tag">{t}</span>)}
            </div>
          )}

          {/* Expanded: radar + manual eval */}
          {expanded && (
            <div className="output-expanded">
              <div className="section-label" style={{ marginTop: 16 }}>Radar des scores</div>
              <ScoreRadar outputs={radarData} />

              <div className="section-label" style={{ marginTop: 16 }}>Évaluation manuelle</div>
              <div className="manual-scores-grid">
                {['visual', 'code', 'security', 'logic'].map(k => (
                  <div key={k} className="manual-score-field">
                    <label>{k.charAt(0).toUpperCase() + k.slice(1)}</label>
                    <input
                      type="number"
                      min="0" max="10" step="0.5"
                      placeholder={output.judge_score?.[k] ?? '—'}
                      value={manualScores[k]}
                      onChange={e => setManualScores(s => ({ ...s, [k]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
              <textarea
                className="manual-notes"
                placeholder="Notes personnelles..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={2}
              />
              <div className="manual-actions">
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => handleSaveManual('accepted')}
                  disabled={saving}
                >
                  <CheckCircle size={11} /> Accepter
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => handleSaveManual('modified')}
                  disabled={saving}
                >
                  Modifier & Accepter
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => handleSaveManual('rejected')}
                  disabled={saving}
                >
                  <XCircle size={11} /> Rejeter
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
