import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Send,
  RefreshCw,
  BookTemplate,
  BarChart2,
  ChevronDown,
  ChevronUp,
  XCircle,
} from "lucide-react";
import {
  getSession,
  getSessionGenerations,
  createGeneration,
  getGeneration,
  getTemplatesByDomain,
  createTemplate,
  getSessionLeaderboard,
  cancelGeneration,
} from "../services/api";
import { useAppStore } from "../store";
import OutputCard from "../components/ui/OutputCard";
import { ScoreBar, ProgressionChart } from "../components/charts/ScoreCharts";
import "./SessionDetail.css";

export default function SessionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast, addPolling, removePolling } = useAppStore();

  const [session, setSession] = useState(null);
  const [generations, setGenerations] = useState([]);
  const [prompt, setPrompt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const pollingRef = useRef({});

  const loadGenerations = useCallback(async () => {
    const gens = await getSessionGenerations(id);
    setGenerations(gens);
    return gens;
  }, [id]);

  const loadLeaderboard = useCallback(() => {
    getSessionLeaderboard(id)
      .then(setLeaderboard)
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    getSession(id)
      .then(setSession)
      .catch(() => navigate("/sessions"));
    loadGenerations();
    loadLeaderboard();
  }, [id]);

  useEffect(() => {
    if (session?.domain) {
      getTemplatesByDomain(session.domain)
        .then(setTemplates)
        .catch(() => {});
    }
  }, [session?.domain]);

  // Poll pending/generating generations
  useEffect(() => {
    const pending = generations.filter((g) =>
      ["pending", "generating", "evaluating"].includes(g.status),
    );
    pending.forEach((g) => {
      if (pollingRef.current[g.id]) return;
      pollingRef.current[g.id] = setInterval(async () => {
        try {
          const updated = await getGeneration(g.id);
          setGenerations((prev) =>
            prev.map((x) => (x.id === updated.id ? updated : x)),
          );
          if (updated.status === "complete" || updated.status === "failed") {
            clearInterval(pollingRef.current[g.id]);
            delete pollingRef.current[g.id];
            loadLeaderboard();
          }
        } catch {}
      }, 2500);
    });
    return () => {};
  }, [generations.map((g) => g.id + g.status).join(",")]);

  useEffect(() => {
    return () => Object.values(pollingRef.current).forEach(clearInterval);
  }, []);

  const handleSubmit = async () => {
    if (!prompt.trim()) return;
    setSubmitting(true);
    try {
      const gen = await createGeneration({
        session_id: id,
        prompt: prompt.trim(),
      });
      setGenerations((prev) => [gen, ...prev]);
      setPrompt("");
      addToast("Génération lancée", "info");
    } catch {
      addToast("Erreur génération", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUseTemplate = (t) => {
    setPrompt(t.content);
    setShowTemplates(false);
  };

  const handleSaveTemplate = async () => {
    if (!prompt.trim()) return;
    const name = window.prompt("Nom du template :");
    if (!name) return;
    setSavingTemplate(true);
    try {
      await createTemplate({
        name,
        domain: session.domain,
        content: prompt.trim(),
      });
      const updated = await getTemplatesByDomain(session.domain);
      setTemplates(updated);
      addToast("Template sauvegardé", "success");
    } catch {
      addToast("Erreur sauvegarde template", "error");
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleCancel = async (genId) => {
    if (!window.confirm("Annuler cette génération ?")) return;
    try {
      await cancelGeneration(genId);
      addToast("Annulation demandée", "info");
      loadGenerations();
    } catch {
      addToast("Erreur lors de l'annulation", "error");
    }
  };

  // Build progression data from generations
  const progressionData = generations
    .filter((g) => g.status === "complete" && g.outputs?.length)
    .slice()
    .reverse()
    .map((g, i) => {
      const point = { round: `R${g.round_number}` };
      g.outputs.forEach((o) => {
        if (o.judge_average)
          point[o.model_name.split(" ")[0]] = o.judge_average;
      });
      return point;
    });

  if (!session) return <div className="loading-row">Chargement...</div>;

  return (
    <div>
      <div className="page-header">
        <div
          className="flex justify-between items-center"
          style={{ flexDirection: "row" }}
        >
          <div>
            <h1 className="page-title">{session.name}</h1>
            <p className="page-subtitle">
              {session.domain.replace("_", " ")} · Juge : {session.judge_model}
            </p>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setShowLeaderboard((l) => !l)}
          >
            <BarChart2 size={12} />
            Leaderboard
          </button>
        </div>
      </div>

      {/* Leaderboard panel */}
      {showLeaderboard && leaderboard.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="section-label">Classement — Session courante</div>
          <div className="leaderboard">
            {leaderboard.map((m, i) => (
              <div key={m.model_id} className="lb-row">
                <span className="lb-rank mono">#{i + 1}</span>
                <span className="lb-name">{m.model_name}</span>
                <div className="lb-bar-track">
                  <div
                    className="lb-bar-fill"
                    style={{ width: `${(m.avg / 10) * 100}%` }}
                  />
                </div>
                <span className="lb-score mono">{m.avg.toFixed(1)}</span>
              </div>
            ))}
          </div>
          {progressionData.length > 1 && (
            <>
              <div className="section-label" style={{ marginTop: 20 }}>
                Progression
              </div>
              <ProgressionChart sessions={progressionData} />
            </>
          )}
        </div>
      )}

      {/* Prompt input */}
      <div className="prompt-area card">
        <div className="prompt-header">
          <span className="section-label" style={{ margin: 0 }}>
            Prompt
          </span>
          <div className="flex gap-8">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setShowTemplates((t) => !t)}
            >
              <BookTemplate size={11} />
              Templates
            </button>
            {prompt.trim() && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={handleSaveTemplate}
                disabled={savingTemplate}
              >
                Sauvegarder
              </button>
            )}
          </div>
        </div>

        {showTemplates && templates.length > 0 && (
          <div className="templates-dropdown">
            {templates.map((t) => (
              <div
                key={t.id}
                className="template-item"
                onClick={() => handleUseTemplate(t)}
              >
                <span className="template-name">{t.name}</span>
                <span className="template-preview">
                  {t.content.slice(0, 60)}...
                </span>
              </div>
            ))}
          </div>
        )}

        <textarea
          className="prompt-textarea"
          placeholder={`Décrivez ce que vous souhaitez générer en ${session.domain.replace("_", " ")}...`}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={4}
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.metaKey) handleSubmit();
          }}
        />
        <div className="prompt-footer">
          <span className="prompt-hint">⌘ + Enter pour envoyer</span>
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={submitting || !prompt.trim()}
          >
            <Send size={12} />
            {submitting ? "Envoi..." : "Générer"}
          </button>
        </div>
      </div>

      {/* Generations */}
      {generations.map((gen) => (
        <div key={gen.id} className="generation-block">
          <div className="generation-header">
            <div className="flex items-center gap-8">
              <div className={`status-dot status-${gen.status}`} />
              <span className="generation-round mono">
                Round {gen.round_number}
              </span>
              <span className="generation-status">{gen.status}</span>
              {["pending", "generating", "evaluating"].includes(gen.status) && (
                <button
                  className="btn btn-icon btn-sm text-error"
                  onClick={() => handleCancel(gen.id)}
                  title="Annuler la génération"
                  style={{ marginLeft: 8 }}
                >
                  <XCircle size={14} />
                </button>
              )}
            </div>
            <span className="generation-date">
              {new Date(gen.created_at).toLocaleString("fr")}
            </span>
          </div>

          <div className="generation-prompt">{gen.prompt}</div>

          {/* Status feedback */}
          {["pending", "generating", "evaluating"].includes(gen.status) && (
            <div className="loading-row">
              <RefreshCw
                size={12}
                style={{ animation: "spin 1s linear infinite" }}
              />
              {gen.status === "generating" && "Génération en cours..."}
              {gen.status === "evaluating" && "Évaluation par le juge..."}
              {gen.status === "pending" && "En attente..."}
            </div>
          )}

          {/* Outputs grid */}
          {gen.outputs?.length > 0 && (
            <>
              {/* Score comparison bar */}
              {gen.outputs.some((o) => o.judge_average) && (
                <div style={{ marginBottom: 16 }}>
                  <div className="section-label">Comparaison des scores</div>
                  <ScoreBar outputs={gen.outputs} />
                </div>
              )}

              <div className="outputs-grid">
                {gen.outputs.map((output) => (
                  <OutputCard
                    key={output.id}
                    output={output}
                    onUpdate={loadGenerations}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      ))}

      {generations.length === 0 && (
        <div className="empty-state">
          <Send size={32} />
          <p>Aucune génération. Rédigez un prompt et lancez.</p>
        </div>
      )}
    </div>
  );
}
