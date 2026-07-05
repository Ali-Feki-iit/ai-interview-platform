from app.services.llm_client import generate_json


def classify_document_type(text: str) -> dict:
    system_prompt = """
You are a document classification assistant.

Your task is to classify the provided document text into exactly one of these types:

1. cv
   A resume or curriculum vitae. It usually contains candidate name, email, phone,
   education, experience, projects, skills, certifications, languages.

2. internship_subject
   An internship topic or project proposal. It usually contains a title, objectives,
   required skills, technologies, responsibilities, deliverables, duration, laboratory,
   company, or department.

3. unknown
   The document is not clearly a CV or an internship subject.

Return only valid JSON with this exact structure:
{
  "document_type": "cv | internship_subject | unknown",
  "confidence": 0-100,
  "reason": "short explanation"
}
"""

    user_prompt = f"""
Classify the following document:

{text[:6000]}
"""

    result = generate_json(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        temperature=0
    )

    return result