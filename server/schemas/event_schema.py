from typing import Literal

from pydantic import BaseModel, Field


class EventSchema(BaseModel):
    event: Literal[
        "on_chat_model_start",
        "on_chat_model_stream",
        "on_chat_model_end",
        "on_tool_start",
        "on_tool_end",
        "on_tool_error",
        "erro",
        "fim",
    ]
    data: dict = Field(default_factory=dict)
