from collections.abc import AsyncIterator
from typing import Any

from langchain_core.messages import HumanMessage
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph.state import CompiledStateGraph

from agent.graph import create_graph
from schemas.event_schema import EventSchema


class ChatService:
    def __init__(self, graph: CompiledStateGraph) -> None:
        self._graph = graph

    async def create_events(self, text: str, chat_id: str) -> AsyncIterator[EventSchema]:
        async for ev in self._graph.astream_events(
            {"messages": [HumanMessage(content=text)]},
            config={"configurable": {"thread_id": chat_id}},
            version="v2",
            include_types=["chat_model", "tool"],
        ):
            evento = traduzir_evento(ev)
            if evento is not None:
                yield evento


def create_chat_service() -> ChatService:
    return ChatService(create_graph(InMemorySaver()))


def traduzir_evento(ev: dict[str, Any]) -> EventSchema | None:
    """Reduz um evento do astream_events a dados simples, que viram JSON.

    Devolve None quando não há nada útil para o cliente.
    """
    nome, dados = ev["event"], ev["data"]

    match nome:
        case "on_chat_model_start":
            return EventSchema(event=nome)
        case "on_chat_model_stream":
            token = dados["chunk"].text
            return EventSchema(event=nome, data={"token": token}) if token else None
        case "on_chat_model_end":
            saida = dados["output"]
            chamadas = [{"name": t["name"], "args": t["args"]} for t in saida.tool_calls]
            return EventSchema(
                event=nome, data={"content": saida.text, "tool_calls": chamadas}
            )
        case "on_tool_start":
            return EventSchema(event=nome, data={"name": ev["name"], "input": dados["input"]})
        case "on_tool_end":
            return EventSchema(
                event=nome, data={"name": ev["name"], "output": dados["output"].content}
            )
        case "on_tool_error":
            return EventSchema(
                event=nome, data={"name": ev["name"], "error": str(dados.get("error"))}
            )
    return None
