from app.services.llm_client import generate_json


def analyze_subject(subject_text: str) -> dict:
    """
    Analyze an internship subject text and return structured JSON.
    """

    system_prompt = """
Tu es un expert RH et encadrant technique spécialisé dans l'analyse des sujets de stage en informatique.

Ta tâche est d'extraire les informations importantes d'un sujet de stage.
Tu dois retourner uniquement un JSON valide.
Ne retourne aucun texte en dehors du JSON.
"""

    user_prompt = f"""
Analyse le sujet de stage suivant et structure les informations.

Retourne exactement ce format JSON :

{{
  "subject_title": "",
  "company_or_department": "",
  "subject_summary": "",
  "objectives": [],
  "required_skills": [],
  "optional_skills": [],
  "technologies": [],
  "programming_languages": [],
  "frameworks": [],
  "databases": [],
  "responsibilities": [],
  "expected_level": "",
  "duration": "",
  "deliverables": [],
  "keywords": [],
  "difficulty_level": "",
  "technical_domains": []
}}

Sujet de stage :

{subject_text}
"""

    return generate_json(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        temperature=0.1
    )