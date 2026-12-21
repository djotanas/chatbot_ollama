"""Traduz eventos do LangGraph (astream_events v2) para o EventSchema da API.

Só transforma; quem escolhe o handler pelo nome do evento é o StreamDispatcher.
Eventos sem nada útil para o cliente viram None.
"""

from collections.abc import Callable, Mapping
from typing import Any

from schemas.event_schema import EventSchema

RawEvent = Mapping[str, Any]
Handler = Callable[[RawEvent], EventSchema | None]


class Adapter:
    @property
    def handlers(self) -> dict[str, Handler]:
        return {
            "on_chat_model_start": self.chat_model_start,
            "on_chat_model_stream": self.chat_model_stream,
            "on_chat_model_end": self.chat_model_end,
            "on_tool_start": self.tool_start,
            "on_tool_end": self.tool_end,
            "on_tool_error": self.tool_error,
        }

    @staticmethod
    def chat_model_start(ev: RawEvent) -> EventSchema:
        return EventSchema(event=ev["event"])

    @staticmethod
    def chat_model_stream(ev: RawEvent) -> EventSchema | None:
        token = ev["data"]["chunk"].text
        return EventSchema(event=ev["event"], data={"token": token}) if token else None

    @staticmethod
    def chat_model_end(ev: RawEvent) -> EventSchema:
        out = ev["data"]["output"]
        calls = [{"name": t["name"], "args": t["args"]} for t in out.tool_calls]
        return EventSchema(event=ev["event"], data={"content": out.text, "tool_calls": calls})

    @staticmethod
    def tool_start(ev: RawEvent) -> EventSchema:
        return EventSchema(event=ev["event"], data={"name": ev["name"], "input": ev["data"]["input"]})

    @staticmethod
    def tool_end(ev: RawEvent) -> EventSchema:
        return EventSchema(event=ev["event"], data={"name": ev["name"], "output": ev["data"]["output"].content})

    @staticmethod
    def tool_error(ev: RawEvent) -> EventSchema:
        return EventSchema(event=ev["event"], data={"name": ev["name"], "error": str(ev["data"].get("error"))})
