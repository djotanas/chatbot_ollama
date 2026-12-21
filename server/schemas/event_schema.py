from typing import Literal

from pydantic import BaseModel

EventName = Literal[
    "on_chat_model_start",
    "on_chat_model_stream",
    "on_chat_model_end",
    "on_tool_start",
    "on_tool_end",
    "on_tool_error",
]


class EventSchema(BaseModel):
    event: EventName
    data: dict = {}
