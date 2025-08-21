import os
from dotenv import load_dotenv

from langchain_community.vectorstores import FAISS
from langchain_community.document_loaders import GoogleDriveLoader
from langchain.text_splitter import CharacterTextSplitter
from langchain_google_genai.embeddings import GoogleGenerativeAIEmbeddings
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.chains import RetrievalQAWithSourcesChain
from langchain.prompts import PromptTemplate

# Load environment variables
load_dotenv()

# Constants
GOOGLE_DRIVE_FOLDER_ID = "1QL4ZqZg1_E6GJSi2EPRq41BWXew1URKZ"
INDEX_PATH = "app/vectorstore/faiss_index"


# ----------------------------
# Build FAISS index from Google Drive (if not already built)
# ----------------------------
def load_and_index_from_drive():
    print("🔍 Syncing & indexing Google Drive documents...")

    try:
        # ✅ Skip if already indexed
        if os.path.exists(INDEX_PATH) and os.listdir(INDEX_PATH):
            print("✅ FAISS index already exists. Skipping re-indexing.")
            return "✅ FAISS index already exists. Skipped re-indexing."

        # ✅ Load from Google Drive
        loader = GoogleDriveLoader(
            folder_id=GOOGLE_DRIVE_FOLDER_ID,
            recursive=True,
            file_types=["pdf", "document", "sheet"]  # Supported file types
        )
        docs = loader.load()
        docs = [doc for doc in docs if doc.page_content and doc.page_content.strip()]

        if not docs:
            raise ValueError("No valid documents found in Google Drive.")

        # ✅ Split documents into chunks
        splitter = CharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
        split_docs = splitter.split_documents(docs)
        print(f"📄 Documents loaded and split into {len(split_docs)} chunks.")

        # ✅ Load embeddings
        api_key = os.getenv("GOOGLE_API_KEY")
        if not api_key:
            raise ValueError("Missing GOOGLE_API_KEY in .env file.")

        embeddings = GoogleGenerativeAIEmbeddings(
            model="models/embedding-001",
            google_api_key=api_key
        )

        # ✅ Build and save FAISS index
        vectorstore = FAISS.from_documents(split_docs, embedding=embeddings)
        os.makedirs(INDEX_PATH, exist_ok=True)
        vectorstore.save_local(INDEX_PATH)

        print("✅ FAISS index saved to:", INDEX_PATH)
        return f"✅ Indexed {len(split_docs)} documents from Google Drive."

    except Exception as e:
        print(f"❌ Failed to build FAISS index: {str(e)}")
        return f"❌ Indexing failed: {str(e)}"


# ----------------------------
# Load FAISS index & Gemini QA Chain (RAG)
# ----------------------------
def load_index_and_qa():
    try:
        api_key = os.getenv("GOOGLE_API_KEY")
        if not api_key:
            raise ValueError("Missing GOOGLE_API_KEY in .env file.")

        embeddings = GoogleGenerativeAIEmbeddings(
            model="models/embedding-001",
            google_api_key=api_key
        )

        vectorstore = FAISS.load_local(
            INDEX_PATH,
            embeddings,
            allow_dangerous_deserialization=True
        )
        retriever = vectorstore.as_retriever()

        gemini_llm = ChatGoogleGenerativeAI(
            model="gemini-1.5-flash",
            temperature=0.3
        )

        # ✅ Correct input variable for StuffDocumentsChain
        prompt = PromptTemplate(
            input_variables=["summaries", "question"],
            template="""
You are a helpful assistant specialized in pharmaceutical forecasting.

Use the following internal document summaries as reference if helpful:
{summaries}

Question: {question}
Answer:"""
        )

        # ✅ Pass correct variable mapping
        qa_chain = RetrievalQAWithSourcesChain.from_chain_type(
            llm=gemini_llm,
            retriever=retriever,
            return_source_documents=True,
            chain_type_kwargs={
                "prompt": prompt,
                "document_variable_name": "summaries"
            }
        )

        print("✅ FAISS index and Gemini chain loaded successfully.")
        return qa_chain

    except Exception as e:
        print(f"❌ Failed to load FAISS QA chain: {str(e)}")
        return None
