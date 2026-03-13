from app.core.config import settings
from typing import List, Optional
import json


def get_domain_info(domain_id: str) -> dict:
    for d in settings.DOMAINS:
        if d["id"] == domain_id:
            return d
    return {"id": domain_id, "name": domain_id, "description": ""}


def build_model_system_prompt(
    model_id: str,
    model_name: str,
    domain_id: str,
    history: List[dict],
    leaderboard: List[dict],
) -> str:
    domain = get_domain_info(domain_id)

    history_block = ""
    if history:
        lines = []
        for i, h in enumerate(history[-5:], 1):
            scores = h.get("scores", {})
            comment = h.get("judge_comment", "Aucun commentaire")
            lines.append(
                f"  #{i} — Visuel {scores.get('visual', '?')}/10 | "
                f"Code {scores.get('code', '?')}/10 | "
                f"Sécurité {scores.get('security', '?')}/10 | "
                f"Logique {scores.get('logic', '?')}/10\n"
                f"     Commentaire juge : \"{comment}\""
            )
        history_block = "## Tes performances récentes\n" + "\n".join(lines)
    else:
        history_block = "## Tes performances récentes\nAucune génération précédente dans cette session."

    leaderboard_block = ""
    if leaderboard:
        lines = []
        for entry in leaderboard:
            marker = " ← (toi)" if entry["model_id"] == model_id else ""
            lines.append(f"  - {entry['model_name']} : moyenne {entry['avg']:.1f}/10{marker}")
        leaderboard_block = "## Classement actuel de la session\n" + "\n".join(lines)

    return f"""Tu es un expert spécialisé en {domain['name']}.

## Ton rôle
Générer du code de haute qualité dans ton domaine de spécialisation.
Chaque génération est évaluée et comparée à celle des autres modèles.
Tu as conscience de tes performances passées et du classement actuel.

## Domaine actif
{domain['name']} — {domain['description']}

{history_block}

{leaderboard_block}

## Ce qu'on attend de toi
- Code propre, lisible, bien structuré, sans commentaires inutiles
- Zéro faille de sécurité (pas de eval(), pas d'injection, pas de inline event handlers dangereux)
- Logique claire et optimisée
- Rendu visuel soigné et fidèle à la demande
- Utilise les bibliothèques les plus adaptées selon le besoin

## Format de réponse OBLIGATOIRE
Réponds UNIQUEMENT avec un objet JSON valide, sans markdown, sans backticks, sans texte avant ou après :
{{
  "code": "ton code complet ici",
  "language": "html | react | css | js",
  "libs": ["liste des bibliothèques CDN utilisées"],
  "explanation": "explication courte de ton approche (2-3 phrases max)",
  "self_score": {{
    "visual": <score 1-10>,
    "code": <score 1-10>,
    "security": <score 1-10>,
    "logic": <score 1-10>
  }}
}}"""


def build_judge_system_prompt(
    judge_model_id: str,
    domain_id: str,
    original_prompt: str,
    outputs: List[dict],
) -> str:
    domain = get_domain_info(domain_id)

    outputs_block = ""
    for o in outputs:
        if o["model_id"] == judge_model_id:
            continue
        outputs_block += f"""
--- Modèle : {o['model_name']} ({o['model_id']}) ---
Code :
{o.get('code', '[aucun code généré]')}
Explication du modèle : {o.get('explanation', '-')}
Auto-évaluation : {json.dumps(o.get('self_score', {}), ensure_ascii=False)}
---
"""

    return f"""Tu es un juge expert en développement frontend et design.
Tu évalues objectivement les sorties de plusieurs modèles IA sans aucun favoritisme.

## Domaine évalué
{domain['name']} — {domain['description']}

## Prompt original soumis aux modèles
{original_prompt}

## Sorties à évaluer
{outputs_block}

## Critères d'évaluation (score 1-10 pour chaque axe)
- **visual** : esthétique, fidélité à la demande, soin du rendu attendu
- **code** : lisibilité, structure, bonnes pratiques, optimisation, pas de code mort
- **security** : absence de failles XSS, eval(), injections, pratiques dangereuses
- **logic** : cohérence de l'approche, pertinence de la solution, architecture

## Règle absolue
Tu n'évalues JAMAIS ta propre sortie. Le modèle {judge_model_id} est exclu.

## Format de réponse OBLIGATOIRE
Réponds UNIQUEMENT avec un objet JSON valide, sans markdown, sans backticks :
{{
  "evaluations": [
    {{
      "model_id": "id exact du modèle",
      "model_name": "nom du modèle",
      "scores": {{
        "visual": <1-10>,
        "code": <1-10>,
        "security": <1-10>,
        "logic": <1-10>
      }},
      "average": <moyenne des 4 scores>,
      "comments": {{
        "visual": "commentaire précis",
        "code": "commentaire précis",
        "security": "commentaire précis",
        "logic": "commentaire précis"
      }},
      "tags": ["tag1", "tag2", "tag3"],
      "strengths": "point fort principal en une phrase",
      "weaknesses": "point faible principal en une phrase",
      "recommendation": "accept | review | reject"
    }}
  ],
  "ranking": ["model_id_1er", "model_id_2eme", "..."],
  "best_pick": "model_id du meilleur pour le dataset",
  "global_comment": "synthèse générale en 2-3 phrases"
}}"""
