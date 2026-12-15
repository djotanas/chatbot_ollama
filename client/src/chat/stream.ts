import type { EventoChat } from './eventos'

function lerBloco(bloco: string): EventoChat | null {
  let event = ''
  const data: string[] = []
  for (const linha of bloco.split('\n')) {
    // Linhas que começam com ":" são keep-alive e não têm campo.
    if (linha.startsWith('event:')) event = linha.slice(6).trim()
    else if (linha.startsWith('data:')) data.push(linha.slice(5).trimStart())
  }
  return event && data.length ? ({ event, data: JSON.parse(data.join('\n')) } as EventoChat) : null
}

/** Separa um fluxo de texto SSE em eventos, mesmo quando um evento chega partido. */
export async function* lerSSE(partes: AsyncIterable<string>): AsyncGenerator<EventoChat> {
  let resto = ''
  for await (const parte of partes) {
    resto += parte
    // Um \r no fim pode ser metade de um \r\n: espera a próxima parte.
    const corte = resto.endsWith('\r') ? resto.length - 1 : resto.length
    const blocos = (resto.slice(0, corte).replace(/\r\n?/g, '\n') + resto.slice(corte)).split('\n\n')
    resto = blocos.pop()!
    for (const bloco of blocos) {
      const evento = lerBloco(bloco)
      if (evento) yield evento
    }
  }
}

async function* lerTexto(corpo: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const leitor = corpo.getReader()
  const decoder = new TextDecoder()
  try {
    while (true) {
      const { done, value } = await leitor.read()
      if (done) return
      yield decoder.decode(value, { stream: true })
    }
  } finally {
    leitor.releaseLock()
  }
}

// EventSource só faz GET, e a rota é POST: por isso o fetch com leitura manual.
export async function* conversar(text: string, chat_id: string, signal: AbortSignal): AsyncGenerator<EventoChat> {
  const resposta = await fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, chat_id }),
    signal,
  })
  if (!resposta.ok || !resposta.body) throw new Error(`POST /chat respondeu ${resposta.status}`)
  yield* lerSSE(lerTexto(resposta.body))
}
