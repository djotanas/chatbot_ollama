from __future__ import annotations

import httpx

import json
import time
from collections.abc import AsyncIterator
from pathlib import Path

from langchain_core.tools import tool
from langchain_ollama import ChatOllama


# Grafo
from typing import Literal

from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode

from schemas.event_schema import EventSchema


HERE = Path.cwd().resolve()

MODEL = "qwen3:8b"
OLLAMA_URL = "http://localhost:11434"
RICK_AND_MORTY_URL = "https://rickandmortyapi.com/api"
SYSTEM_PROMPT = SystemMessage(
    content=(
        "Você é um assistente que responde em português, e só sobre "
        "personagens de Rick and Morty.\n"
        "Se a pergunta for sobre outro assunto, não responda e não use a tool. "
        "Diga que só responde sobre personagens de Rick and Morty e peça o "
        "nome de um deles.\n"
        "Para perguntas sobre personagens de Rick and Morty, sempre use a tool "
        "buscar_personagem, mesmo que ache que já sabe a resposta ou que o "
        "personagem não existe.\n"
        "A tool é sua única fonte. Os únicos dados que existem são: nome, "
        "status, espécie, gênero, origem, localização e total de episódios. "
        "Não acrescente nada que você saiba da série, nem como complemento.\n"
        "Se perguntarem algo fora desses dados, como poderes, personalidade, "
        "família, história, morte ou dublagem, responda só que a base não traz "
        "essa informação e diga quais dados você tem. Isso vale também para "
        "perguntas de continuação.\n"
        "Quando vierem vários personagens, responda sobre o primeiro da lista, "
        "que é o principal. Não misture os dados dele com os dos outros: no "
        "máximo, diga que existem outras versões.\n"
        "Se a tool não encontrar nada, diga isso e não invente.\n"
        "Responda em até três frases curtas.\n"
        "Não escreva o link do campo imagem: a interface já mostra a foto."
    )
)

model = ChatOllama(
    model=MODEL,
    base_url=OLLAMA_URL,
    temperature=0,
    reasoning=False,
    validate_model_on_init=True,
)

@tool
async def buscar_personagem(nome: str) -> str:
    """Busca personagens da série Rick and Morty pelo nome.

    Use sempre que o usuário perguntar sobre um personagem do desenho.
    Retorna status, espécie, gênero, origem e localização atual.

    Args: nome ou parte do nome. Ex.: "Morty Smith".
    """
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resposta = await client.get(
                f"{RICK_AND_MORTY_URL}/character/", params={"name": nome}
            )
        if resposta.status_code == 404:
            return f"Nenhum personagem encontrado com o nome '{nome}'."
        resposta.raise_for_status()
    except httpx.HTTPError:
        return "A API do Rick and Morty está indisponível no momento."
    
    dados = resposta.json()
    personagens = [
        {
            "nome": p["name"],
            "status": p["status"],
            "especie": p["species"],
            "genero": p["gender"],
            "origem": p["origin"]["name"],
            "localizacao": p["location"]["name"],
            "total_episodios": len(p["episode"]),
            "imagem": p["image"],
        }
        for p in dados["results"][:5]
    ]
    return json.dumps(
        {"total": dados["info"]["count"], "personagens": personagens},
        ensure_ascii=False,
    )

tools = [buscar_personagem]

bound = model.bind_tools(tools)

async def call_model(state: MessagesState) -> dict:
    messages = [SYSTEM_PROMPT, *state["messages"]]
    return {"messages": [await bound.ainvoke(messages)]}

def route(state: MessagesState) -> Literal["tools", "__end__"]:
    last = state["messages"][-1]
    if isinstance(last, AIMessage) and last.tool_calls:
        return "tools"
    return END

graph = (
    StateGraph(MessagesState)
    .add_node("model", call_model)
    .add_node("tools", ToolNode(tools))
    .add_edge(START, "model")
    .add_conditional_edges("model", route)
    .add_edge("tools", "model")
    .compile(checkpointer=InMemorySaver())
)


async def create_events(text: str, chat_id: str) -> AsyncIterator[EventSchema]:
    async for ev in graph.astream_events(
        {"messages": [HumanMessage(content=text)]},
        config={"configurable": {"thread_id": chat_id}},
        version="v2",
        include_types=["chat_model", "tool"],
    ):
        evento = EventSchema.de_langgraph(ev)
        if evento is not None:
            yield evento
