from app.services.llm_client import generate_json


def match_cv_subject(cv_analysis: dict, subject_analysis: dict) -> dict:
    """
    Compare a candidate CV analysis with an internship subject analysis.
    Return a structured matching result.
    """

    system_prompt = """
Tu es un expert RH spécialisé dans la présélection de candidats pour des stages en informatique.

Ta tâche est d'évaluer la compatibilité entre un CV analysé et un sujet de stage analysé.

Important :
- Tu aides le recruteur, mais tu ne prends jamais la décision finale.
- Tu dois être objectif.
- Tu dois justifier le score.
- Tu dois retourner uniquement un JSON valide.
"""

    user_prompt = f"""
Compare le profil du candidat avec le sujet de stage.

CV analysé :

{cv_analysis}

Sujet de stage analysé :

{subject_analysis}

Retourne exactement ce format JSON :

{{
  "match_score": 0,
  "compatibility_level": "",
  "score_explanation": "",
  "common_skills": [],
  "common_technologies": [],
  "missing_skills": [],
  "missing_technologies": [],
  "candidate_strengths": [],
  "candidate_weaknesses": [],
  "risks": [],
  "interview_focus_points": [],
  "recommendations": [],
  "final_opinion": ""
}}

Règles de scoring :
- 0 à 39 : Correspondance faible
- 40 à 69 : Correspondance moyenne
- 70 à 100 : Correspondance élevée

Le score doit tenir compte de :
- compétences techniques communes
- technologies communes
- projets similaires
- niveau académique
- expérience pratique
- compétences manquantes
- adéquation avec les objectifs du stage
"""

    return generate_json(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        temperature=0.1
    )