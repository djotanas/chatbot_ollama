# Chatbot Rick and Morty

Chatbot que responde em português sobre personagens de Rick and Morty. O modelo roda localmente no [Ollama](https://ollama.com) e busca os dados na [Rick and Morty API](https://rickandmortyapi.com). A resposta aparece na tela conforme é gerada.

| Parte | Tecnologias |
| --- | --- |
| `server/` | Python, FastAPI, LangChain, LangGraph |
| `client/` | React, TypeScript, Vite |
| Modelo | `qwen3:8b` no Ollama |

## Pré-requisitos

- [Ollama](https://ollama.com/download)
- [uv](https://docs.astral.sh/uv/getting-started/installation/), que gerencia o Python e as dependências do servidor
- [Node.js](https://nodejs.org) 20.19+ ou 22.12+
- Cerca de 5,2 GB livres em disco para o modelo
- Internet: as consultas sobre personagens usam uma API pública, sem chave

O servidor exige Python 3.14 ou superior. Se você não tiver, o `uv` baixa a versão certa no passo 3.

## Como rodar

### 1. Clone o repositório

```bash
git clone https://github.com/djotanas/chatbot_ollama.git
cd chatbot_ollama
```

### 2. Baixe o modelo

```bash
ollama pull qwen3:8b
```

O Ollama precisa estar rodando em `http://localhost:11434`. Se o comando acima não conseguir se conectar, abra o aplicativo ou execute `ollama serve` em outro terminal e tente de novo.

### 3. Inicie o servidor

```bash
cd server
uv sync
uv run fastapi dev main.py
```

A API fica em `http://127.0.0.1:8000`, com documentação interativa em `http://127.0.0.1:8000/docs`. Deixe esse terminal aberto.

### 4. Inicie o cliente

Em outro terminal, a partir da raiz do projeto:

```bash
cd client
npm ci
npm run dev
```

Abra `http://localhost:5173` e pergunte, por exemplo, "Quem é Rick Sanchez?". A primeira resposta pode demorar mais, porque o Ollama ainda vai carregar o modelo na memória.

Para encerrar, use `Ctrl+C` nos dois terminais.

## Testar só a API

Com o servidor rodando:

```bash
curl -N http://127.0.0.1:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"text": "Quem é Rick Sanchez?", "chat_id": "teste"}'
```

A resposta chega como Server-Sent Events e termina com o evento `fim`, ou com `erro` em caso de falha. Use o mesmo `chat_id` para continuar uma conversa. O histórico fica só na memória e se perde quando o servidor reinicia.

## Testes e build do cliente

Dentro de `client/`:

```bash
npm test
npm run build
```

## Configuração

O servidor lê variáveis de ambiente ou o arquivo `server/.env`. Para mudar algum valor, copie `server/.env.example` para `server/.env` e reinicie o servidor.

| Variável | Padrão |
| --- | --- |
| `OLLAMA_MODEL` | `qwen3:8b` |
| `OLLAMA_URL` | `http://localhost:11434` |
| `RICK_AND_MORTY_URL` | `https://rickandmortyapi.com/api` |

Para trocar de modelo, escolha um com suporte a tools e baixe-o antes com `ollama pull`.

## Problemas comuns

| Sintoma | O que fazer |
| --- | --- |
| O servidor falha ao iniciar com erro de conexão ou de modelo | O modelo é validado na inicialização. Confirme que o Ollama está rodando e que `qwen3:8b` aparece em `ollama list`. |
| A tela mostra "Não consegui falar com o servidor." | Confirme que o servidor está rodando na porta 8000, para onde o Vite encaminha `/chat`. |
| O chat responde que a API do Rick and Morty está indisponível | Verifique sua conexão e se `https://rickandmortyapi.com` está no ar. |
