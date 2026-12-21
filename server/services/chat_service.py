from collections.abc import AsyncIterator

from agent.adapter import Adapter
from agent.dispatcher import StreamDispatcher
from agent.graph import create_graph
from langgraph.graph.state import CompiledStateGraph
from schemas.event_schema import EventSchema


class ChatService:
    def __init__(self, graph: CompiledStateGraph, dispatcher: StreamDispatcher) -> None:
        self._graph = graph
        self._dispatcher = dispatcher

    async def execute(self, text: str) -> AsyncIterator[EventSchema]:
        async for ev in self._graph.astream_events(
            {"messages": [{"role": "user", "content": text}]},
            version="v2",
            include_types=StreamDispatcher.INCLUDE_TYPES,
        ):
            if evento := self._dispatcher.dispatch(ev):
                yield evento


def create_chat_service() -> ChatService:
    return ChatService(create_graph(), StreamDispatcher(Adapter()))
