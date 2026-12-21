"""Despacha um evento do astream_events para o handler do Adapter dono daquele nome.

Eventos desconhecidos falham de propósito: se o LangGraph passar a emitir um
evento novo dentro de INCLUDE_TYPES, queremos saber em vez de descartá-lo calado.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping
from typing import Any

from agent.adapter import Adapter
from schemas.event_schema import EventSchema

INCLUDE_TYPES = ["chat_model", "tool"]

RawEvent = Mapping[str, Any]
Handler = Callable[[RawEvent], EventSchema | None]


class UnknownStreamType(RuntimeError):
    def __init__(self, kind: str) -> None:
        super().__init__(f"unknown stream type: {kind}")
        self.kind = kind


class StreamDispatcher:
    def __init__(self, handlers: Mapping[str, Handler]) -> None:
        self._handlers = dict(handlers)

    @classmethod
    def from_adapter(cls, adapter: Adapter) -> StreamDispatcher:
        return cls(adapter.handlers)

    @property
    def include_types(self) -> list[str]:
        return list(INCLUDE_TYPES)

    def dispatch(self, event: RawEvent) -> EventSchema | None:
        kind = event["event"]
        handler = self._handlers.get(kind)
        if handler is None:
            raise UnknownStreamType(kind)
        return handler(event)
