from typing import Any

import httpx

from core.config import settings


class ApiIndisponivel(Exception):
    """A API do Rick and Morty não respondeu ou respondeu com erro."""


async def buscar_personagens(nome: str) -> dict[str, Any] | None:
    """Devolve a primeira página da busca, ou None se ninguém tem esse nome."""
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resposta = await client.get(
                f"{settings.rick_and_morty_url}/character/", params={"name": nome}
            )
        if resposta.status_code == 404:
            return None
        resposta.raise_for_status()
    except httpx.HTTPError as erro:
        raise ApiIndisponivel from erro

    return resposta.json()
