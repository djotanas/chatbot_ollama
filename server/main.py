from fastapi import FastAPI

from controllers import chat

app = FastAPI(title="Chatbot API", version="1.0.0")

app.include_router(chat.router)
