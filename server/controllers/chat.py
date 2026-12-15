from collections.abc import AsyncIterable

from fastapi import APIRouter
from fastapi.sse import EventSourceResponse, ServerSentEvent
from schemas.input_schema import InputSchema

from configs.setup import create_events

router = APIRouter(prefix="/chat", tags=["chat"])

@router.post("", response_class=EventSourceResponse)
async def chat(input: InputSchema) -> AsyncIterable[ServerSentEvent]:
    try:
        async for evento in create_events(input.text, input.chat_id):
            yield ServerSentEvent(data=evento.data, event=evento.event)
    except Exception:
        yield ServerSentEvent(data={"mensagem": "Falha ao gerar a resposta"}, event="erro")
        return

    yield ServerSentEvent(data={"chat_id": input.chat_id}, event="fim")
