"""Adapter entre os eventos do LangGraph (astream_events v2) e o EventSchema da API."""

from collections.abc import Callable
from typing import Any

from schemas.event_schema import EventSchema

RawEvent = dict[str, Any]


class Adapter:
    """Reduz um evento do astream_events a dados simples, que viram JSON.

    Só transforma; quem escolhe o handler pelo nome do evento é o StreamDispatcher.
    Eventos sem nada útil para o cliente viram None.
    """

    @property
    def handlers(self) -> dict[str, Callable[[RawEvent], EventSchema | None]]:
        return {
            "on_chat_model_start": self._chat_model_start,
            "on_chat_model_stream": self._chat_model_stream,
            "on_chat_model_end": self._chat_model_end,
            "on_tool_start": self._tool_start,
            "on_tool_end": self._tool_end,
            "on_tool_error": self._tool_error,
        }

    @staticmethod
    def _chat_model_start(ev: RawEvent) -> EventSchema:
        return EventSchema(event=ev["event"])

    @staticmethod
    def _chat_model_stream(ev: RawEvent) -> EventSchema | None:
        token = ev["data"]["chunk"].text
        return EventSchema(event=ev["event"], data={"token": token}) if token else None

    @staticmethod
    def _chat_model_end(ev: RawEvent) -> EventSchema:
        saida = ev["data"]["output"]
        chamadas = [{"name": t["name"], "args": t["args"]} for t in saida.tool_calls]
        return EventSchema(
            event=ev["event"], data={"content": saida.text, "tool_calls": chamadas}
        )

    @staticmethod
    def _tool_start(ev: RawEvent) -> EventSchema:
        return EventSchema(
            event=ev["event"], data={"name": ev["name"], "input": ev["data"]["input"]}
        )

    @staticmethod
    def _tool_end(ev: RawEvent) -> EventSchema:
        return EventSchema(
            event=ev["event"],
            data={"name": ev["name"], "output": ev["data"]["output"].content},
        )

    @staticmethod
    def _tool_error(ev: RawEvent) -> EventSchema:
        return EventSchema(
            event=ev["event"],
            data={"name": ev["name"], "error": str(ev["data"].get("error"))},
        )
