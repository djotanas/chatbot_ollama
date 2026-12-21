
from pydantic import BaseModel, Field


class InputSchema(BaseModel):
    text: str = Field(min_length=1)