# app/agentic/agents/forecast_agent.py

from app.vectorstore.drive_faiss_index import load_index_and_qa
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_google_genai import ChatGoogleGenerativeAI
from app.services.forecast_validation import run_forecast_validation  # ✅ Correct import

def get_agent():
    qa_chain = load_index_and_qa()
    llm = ChatGoogleGenerativeAI(model="gemini-1.5-flash", temperature=0.3)

    base_prompt = ChatPromptTemplate.from_template(
        """
You are PharmaAI Oracle, a forecasting assistant for pharmaceutical demand.

Help the user by:
- Predicting drug demand using models like ARIMA, Prophet, XGBoost
- Explaining why a model fits a scenario
- Recommending validation metrics like MAPE or residuals
- Describing how to improve forecasting accuracy

Keep your responses concise and rooted in real-world reasoning.
Question: {question}
"""
    )

    base_chain = base_prompt | llm | StrOutputParser()

    def agent(prompt, context="", simulate=""):
        try:
            # Greeting shortcut
            if prompt.strip().lower() in ["hi", "hello", "hey", "good morning", "good afternoon"]:
                return {
                    "narrative": "👋 Hello! I’m your pharma forecasting assistant. You can ask me about demand prediction, model validation (like MAPE or residuals), or scenario planning.",
                    "reasoning_trace": "",
                    "memory_ids": [],
                }

            # Use RAG chain if available
            if qa_chain is not None:
                rag_response = qa_chain({"question": prompt})
                answer = rag_response.get("answer", "")
                sources = [
                    doc.metadata.get("source", "Unknown")
                    for doc in rag_response.get("source_documents", [])
                ]

                # 🧪 Optional: Extract mock forecast and actuals from answer
                forecast_data = rag_response.get("forecast", [])
                actuals_data = rag_response.get("actuals", [])

                validation_result = None
                if isinstance(forecast_data, list) and isinstance(actuals_data, list) and len(actuals_data) == len(forecast_data):
                    validation_result = run_forecast_validation(actuals_data, forecast_data)

                return {
                    "narrative": answer,
                    "reasoning_trace": "",
                    "memory_ids": [],
                    "sources": sources,
                    "validation": validation_result
                }

            # 🔁 Fallback to LLM
            fallback_response = base_chain.invoke({"question": prompt})

            return {
                "narrative": fallback_response,
                "reasoning_trace": "Fallback to LLM-only response.",
                "memory_ids": [],
                "sources": [],
                "validation": None
            }

        except Exception as e:
            return {"error": str(e)}

    return agent
