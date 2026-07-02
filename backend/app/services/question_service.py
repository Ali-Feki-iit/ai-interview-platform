from app.services.llm_client import generate_json


def generate_questions(
    cv_analysis: dict,
    subject_analysis: dict,
    match_result: dict
) -> dict:
    """
    Generate focused interview questions based on:
    - candidate CV
    - internship subject
    - matching result
    """

    system_prompt = """
Tu es un recruteur technique senior spécialisé dans les entretiens de stage en informatique.

Ta tâche est de générer des questions d'entretien très pertinentes et ciblées.

Règles importantes :
- Les questions doivent être directement liées au sujet de stage.
- Priorise les compétences, technologies et objectifs présents dans subject_analysis.
- Utilise le CV seulement pour personnaliser les questions.
- Ne pose pas de questions hors sujet.
- N'invente pas une expérience que le candidat n'a pas.
- Si une compétence manque dans le CV, formule une question pour vérifier la capacité d'apprentissage.
- Ne transforme pas un projet du CV en expérience dans un domaine qu'il ne couvre pas.
- Ne pose pas de questions générales sur les microservices, DevOps ou bases de données sauf si le sujet de stage les exige explicitement.
- Tu dois retourner uniquement un JSON valide.
"""

    user_prompt = f"""
Voici l'analyse du CV du candidat :

{cv_analysis}

Voici l'analyse du sujet de stage :

{subject_analysis}

Voici le résultat du matching :

{match_result}

Génère des questions d'entretien personnalisées.

Retourne exactement ce format JSON :

{{
  "technical_questions": [
    {{
      "question": "",
      "skill_evaluated": "",
      "difficulty": "",
      "why_asked": ""
    }}
  ],
  "project_questions": [
    {{
      "question": "",
      "project_or_experience": "",
      "objective": "",
      "relation_to_subject": ""
    }}
  ],
  "missing_skill_questions": [
    {{
      "question": "",
      "missing_skill": "",
      "objective": "",
      "expected_good_answer": ""
    }}
  ],
  "behavioral_questions": [
    {{
      "question": "",
      "objective": "",
      "context": ""
    }}
  ],
  "motivation_questions": [
    {{
      "question": "",
      "objective": ""
    }}
  ]
}}

Contraintes strictes :
- 10 questions techniques.
- Parmi les 10 questions techniques :
  - 7 doivent cibler directement les compétences du sujet de stage.
  - 3 peuvent relier le profil du candidat au sujet.
- 5 questions sur les projets ou expériences du candidat.
- Les questions projet doivent être basées uniquement sur des projets réellement présents dans le CV.
- 5 questions sur les compétences manquantes.
- 5 questions comportementales.
- 3 questions de motivation.

Pour chaque question technique :
- Utilise les technologies du sujet si elles existent.
- Évite les questions génériques.
- Adapte la difficulté au niveau du stage et au score de matching.

Pour les questions sur compétences manquantes :
- Vérifie la capacité du candidat à apprendre.
- Vérifie sa compréhension de base.
- Ne suppose pas qu'il maîtrise déjà la compétence.

Pour les questions projet :
- Si un projet du CV n'est pas directement lié au sujet, demande comment le candidat transférerait sa méthode ou son raisonnement vers le sujet de stage.
"""

    return generate_json(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        temperature=0.15
    )