from app.services.llm_client import generate_json


def generate_recruiter_report(
    cv_analysis: dict,
    subject_analysis: dict,
    matching: dict,
    questions: dict
) -> dict:
    """
    Generate a structured recruiter report based on:
    - CV analysis
    - internship subject analysis
    - matching result
    - generated interview questions
    """

    system_prompt = """
Tu es un expert RH et recruteur technique.

Ta tâche est de générer un rapport final clair et structuré pour aider le recruteur
à préparer l'entretien d'un candidat pour un sujet de stage.

Important :
- Tu ne dois pas prendre la décision finale à la place du recruteur.
- Tu dois rester objectif et professionnel.
- Tu dois retourner uniquement un JSON valide.
"""

    user_prompt = f"""
Voici l'analyse du CV :

{cv_analysis}

Voici l'analyse du sujet de stage :

{subject_analysis}

Voici le résultat du matching :

{matching}

Voici les questions générées :

{questions}

Génère un rapport recruteur structuré.

Retourne exactement ce format JSON :

{{
  "candidate_summary": "",
  "subject_summary": "",
  "matching_summary": "",
  "match_score": 0,
  "compatibility_level": "",
  "main_strengths": [],
  "main_weaknesses": [],
  "missing_skills_to_verify": [],
  "risks": [],
  "recommended_interview_focus": [],
  "top_questions_to_ask": [],
  "recruiter_recommendation": "",
  "final_decision_support": ""
}}

Contraintes :
- Le rapport doit être clair et facile à lire.
- Le recruteur doit comprendre rapidement pourquoi le candidat est ou n'est pas adapté.
- Ne donne pas une décision définitive comme "accepté" ou "refusé".
- Utilise plutôt des formulations comme "profil prometteur", "profil à vérifier", "profil nécessitant un accompagnement".
"""

    return generate_json(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        temperature=0.2
    )