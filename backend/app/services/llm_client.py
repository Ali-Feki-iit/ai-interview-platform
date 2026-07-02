import json
from groq import Groq

from app.core.config import settings


client = Groq(
    api_key=settings.GROQ_API_KEY
)


def generate_json(
    system_prompt: str,
    user_prompt: str,
    temperature: float = 0.2
) -> dict:
    """
    Generate a structured JSON response using Groq API.
    """

    response = client.chat.completions.create(
        model=settings.GROQ_MODEL,
        messages=[
            {
                "role": "system",
                "content": system_prompt
            },
            {
                "role": "user",
                "content": user_prompt
            }
        ],
        temperature=temperature,
        response_format={
            "type": "json_object"
        }
    )

    content = response.choices[0].message.content

    try:
        return json.loads(content)

    except json.JSONDecodeError:
        raise ValueError(
            f"Invalid JSON returned by Groq: {content}"
        )