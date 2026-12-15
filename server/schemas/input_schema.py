
from uuid import uuid4

from pydantic import BaseModel, Field


class InputSchema(BaseModel):
    text: str = Field(min_length=1)
    chat_id: str = Field(default_factory=lambda: str(uuid4()), min_length=1)