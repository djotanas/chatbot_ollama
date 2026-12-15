from collections.abc import AsyncIterable
from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.sse import EventSourceResponse, ServerSentEvent

from schemas.input_schema import InputSchema
from services.chat_service import ChatService, create_chat_service

router = APIRouter(prefix="/chat", tags=["chat"])

ChatServiceDep = Annotated[ChatService, Depends(create_chat_service, scope="lifespan")]


@router.post("", response_class=EventSourceResponse)
async def chat(input: InputSchema, service: ChatServiceDep) -> AsyncIterable[ServerSentEvent]:
    try:
        async for evento in service.create_events(input.text, input.chat_id):
            yield ServerSentEvent(data=evento.data, event=evento.event)
    except Exception:
        yield ServerSentEvent(data={"mensagem": "Falha ao gerar a resposta"}, event="erro")
        return

    yield ServerSentEvent(data={"chat_id": input.chat_id}, event="fim")
