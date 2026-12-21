"""Despacha um evento do astream_events para o handler do Adapter com aquele nome.

Evento desconhecido falha de propósito: se o LangGraph passar a emitir um evento
novo dentro de INCLUDE_TYPES, queremos saber em vez de descartá-lo calado.
"""

from agent.adapter import Adapter, RawEvent
from schemas.event_schema import EventSchema


class StreamDispatcher:
    INCLUDE_TYPES = ["chat_model", "tool"]

    def __init__(self, adapter: Adapter) -> None:
        self._handlers = adapter.handlers

    def dispatch(self, event: RawEvent) -> EventSchema | None:
        kind = event["event"]
        if kind not in self._handlers:
            raise RuntimeError(f"unknown stream type: {kind}")
        return self._handlers[kind](event)
