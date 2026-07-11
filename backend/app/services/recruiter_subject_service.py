from app.services.llm_client import generate_json


def analyze_recruiter_subject(text: str) -> dict:
    system_prompt = """
You are an HR and internship subject analysis assistant.

Analyze the internship subject text and return only valid JSON.

The JSON must follow this structure:
{
  "title": "clear internship subject title",
  "summary": "short summary of the internship subject",
  "objectives": ["objective 1", "objective 2"],
  "required_skills": ["skill 1", "skill 2"],
  "technologies": ["technology 1", "technology 2"],
  "responsibilities": ["responsibility 1", "responsibility 2"],
  "expected_profile": "short description of the expected candidate profile",
  "difficulty_level": "easy | medium | hard",
  "confidence_level": "high | medium | low"
}
"""

    user_prompt = f"""
Analyze this internship subject:

{text[:12000]}
"""

    return generate_json(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        temperature=0.2
    )