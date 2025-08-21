import google.generativeai as genai
from app.core.config import settings

# Initialize Gemini (or PaLM) model
genai.configure(api_key=settings.GOOGLE_API_KEY)

def generate_scenario_summary(event_type: str, impact: str) -> str:
    prompt = (
        f"A pharmaceutical market event occurred:\n"
        f"Event Type: {event_type}\n"
        f"Impact Level: {impact}\n\n"
        f"Summarize the expected changes in:\n"
        f"- Patient outcomes\n"
        f"- Drug demand\n"
        f"- Market strategy\n"
        f"Return a clear, actionable executive summary."
    )

    model = genai.GenerativeModel("gemini-2.0-flash")
    response = model.generate_content(prompt)

    # Extract and return plain text
    return response.text.strip()


