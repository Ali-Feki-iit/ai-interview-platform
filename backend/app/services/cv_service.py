from app.services.llm_client import generate_json


def analyze_cv(cv_text: str) -> dict:
    """
    Analyze a candidate CV text and return structured JSON.
    """

    system_prompt = """
Tu es un expert RH spécialisé dans l'analyse de CV techniques en informatique.

Ta tâche est d'extraire les informations importantes du CV.
Tu dois retourner uniquement un JSON valide.
Ne retourne aucun texte en dehors du JSON.
"""

    user_prompt = f"""
Analyse le CV suivant et structure les informations.

Retourne exactement ce format JSON :

{{
  "candidate_name": "",
  "email": "",
  "phone": "",
  "location": "",
  "profile_summary": "",
  "education": [
    {{
      "degree": "",
      "institution": "",
      "period": ""
    }}
  ],
  "skills": [],
  "technologies": [],
  "programming_languages": [],
  "frameworks": [],
  "databases": [],
  "certifications": [],
  "experiences": [
    {{
      "title": "",
      "company": "",
      "period": "",
      "description": ""
    }}
  ],
  "projects": [
    {{
      "name": "",
      "description": "",
      "technologies": []
    }}
  ],
  "languages": [],
  "strengths": [],
  "missing_information": []
}}

CV :

{cv_text}
"""

    return generate_json(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        temperature=0.1
    )