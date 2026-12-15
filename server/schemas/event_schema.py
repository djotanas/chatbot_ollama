from typing import Any, Literal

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

    @classmethod
    def de_langgraph(cls, ev: dict[str, Any]) -> EventSchema | None:
        """Reduz um evento do astream_events a dados simples, que viram JSON.

        Devolve None quando não há nada útil para o cliente.
        """
        nome, dados = ev["event"], ev["data"]

        match nome:
            case "on_chat_model_start":
                return cls(event=nome)
            case "on_chat_model_stream":
                token = dados["chunk"].text
                # chunks de tool call e de metadados chegam sem texto
                return cls(event=nome, data={"token": token}) if token else None
            case "on_chat_model_end":
                saida = dados["output"]
                tools = [{"name": t["name"], "args": t["args"]} for t in saida.tool_calls]
                return cls(event=nome, data={"content": saida.text, "tool_calls": tools})
            case "on_tool_start":
                return cls(event=nome, data={"name": ev["name"], "input": dados["input"]})
            case "on_tool_end":
                return cls(
                    event=nome, data={"name": ev["name"], "output": dados["output"].content}
                )
            case "on_tool_error":
                return cls(
                    event=nome, data={"name": ev["name"], "error": str(dados.get("error"))}
                )
        return None
