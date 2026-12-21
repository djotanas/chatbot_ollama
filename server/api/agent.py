from collections.abc import AsyncIterable
from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.sse import EventSourceResponse, ServerSentEvent
from schemas.input_schema import InputSchema
from services.chat_service import ChatService, create_chat_service

router = APIRouter(prefix="/agent", tags=["agent"])

agentServiceDep = Annotated[ChatService, Depends(create_chat_service, scope="lifespan")]


@router.post("/execute", response_class=EventSourceResponse)
async def agent_execute(input: InputSchema, service: agentServiceDep) -> AsyncIterable[ServerSentEvent]:
    async for evento in service.execute(input.text):
        yield ServerSentEvent(data=evento.data, event=evento.event)
