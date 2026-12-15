import json

from langchain_core.tools import tool

from clients import rick_and_morty


@tool
async def buscar_personagem(nome: str) -> str:
    """Busca personagens da série Rick and Morty pelo nome.

    Use sempre que o usuário perguntar sobre um personagem do desenho.
    Retorna status, espécie, gênero, origem e localização atual.

    Args: nome ou parte do nome. Ex.: "Morty Smith".
    """
    try:
        dados = await rick_and_morty.buscar_personagens(nome)
    except rick_and_morty.ApiIndisponivel:
        return "A API do Rick and Morty está indisponível no momento."

    if dados is None:
        return f"Nenhum personagem encontrado com o nome '{nome}'."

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
