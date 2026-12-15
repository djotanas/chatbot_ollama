from typing import Literal

from langchain_core.messages import AIMessage
from langchain_ollama import ChatOllama
from langgraph.checkpoint.base import BaseCheckpointSaver
from langgraph.graph import END, START, MessagesState, StateGraph
from langgraph.graph.state import CompiledStateGraph
from langgraph.prebuilt import ToolNode

from agent.prompts import SYSTEM_PROMPT
from agent.tools import tools
from core.config import settings


def route(state: MessagesState) -> Literal["tools", "__end__"]:
    last = state["messages"][-1]
    if isinstance(last, AIMessage) and last.tool_calls:
        return "tools"
    return END


def create_graph(checkpointer: BaseCheckpointSaver) -> CompiledStateGraph:
    """Monta o agente. Consulta o Ollama para validar o modelo."""
    model = ChatOllama(
        model=settings.ollama_model,
        base_url=settings.ollama_url,
        temperature=0,
        reasoning=False,
        validate_model_on_init=True,
    ).bind_tools(tools)

    async def call_model(state: MessagesState) -> dict:
        messages = [SYSTEM_PROMPT, *state["messages"]]
        return {"messages": [await model.ainvoke(messages)]}

    return (
        StateGraph(MessagesState)
        .add_node("model", call_model)
        .add_node("tools", ToolNode(tools))
        .add_edge(START, "model")
        .add_conditional_edges("model", route)
        .add_edge("tools", "model")
        .compile(checkpointer=checkpointer)
    )
