from typing import Literal, get_args

from pydantic import BaseModel, Field

EventName = Literal[
    "on_chat_model_start",
    "on_chat_model_stream",
    "on_chat_model_end",
    "on_tool_start",
    "on_tool_end",
    "on_tool_error",
    "erro",
]

EVENT_NAMES: tuple[str, ...] = get_args(EventName)


class EventSchema(BaseModel):
    event: EventName
    data: dict = Field(default_factory=dict)
