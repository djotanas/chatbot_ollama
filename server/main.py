from api import agent
from fastapi import FastAPI

# Sem CORS: em dev o navegador fala só com o Vite, que faz proxy de /agent.
app = FastAPI(title="Chatbot API", version="1.0.0")
app.include_router(agent.router)
