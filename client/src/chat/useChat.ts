import { useCallback, useEffect, useReducer, useRef } from 'react'

import { INICIAL, reduzir } from './estado'
import { conversar } from './stream'

// crypto.randomUUID não existe fora de https/localhost; getRandomValues existe.
const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

export function useChat() {
  const [estado, despachar] = useReducer(reduzir, INICIAL)
  const chatId = useRef('')
  const pedido = useRef<AbortController | null>(null)

  const cancelar = useCallback(() => {
    pedido.current?.abort()
    pedido.current = null
  }, [])

  useEffect(() => cancelar, [cancelar])

  const perguntar = useCallback(async (pergunta: string) => {
    const texto = pergunta.trim()
    if (!texto || pedido.current) return

    const controle = new AbortController()
    pedido.current = controle
    // O mesmo chat_id em toda a conversa é o que mantém o histórico no servidor.
    chatId.current ||= novoId()
    despachar({ tipo: 'perguntar', texto })

    const falhar = (mensagem: string) => despachar({ tipo: 'evento', evento: { event: 'erro', data: { mensagem } } })
    let terminou = false
    try {
      for await (const evento of conversar(texto, chatId.current, controle.signal)) {
        if (controle.signal.aborted) return
        despachar({ tipo: 'evento', evento })
        terminou = evento.event === 'fim' || evento.event === 'erro'
      }
      if (!terminou && !controle.signal.aborted) falhar('A conexão caiu antes do fim da resposta.')
    } catch {
      if (!controle.signal.aborted) falhar('Não consegui falar com o servidor.')
    } finally {
      if (pedido.current === controle) pedido.current = null
    }
  }, [])

  const parar = useCallback(() => {
    cancelar()
    despachar({ tipo: 'parar' })
  }, [cancelar])

  const novoChat = useCallback(() => {
    cancelar()
    chatId.current = ''
    despachar({ tipo: 'novo' })
  }, [cancelar])

  const selecionar = useCallback((indice: number) => despachar({ tipo: 'selecionar', indice }), [])

  return { estado, perguntar, parar, novoChat, selecionar }
}
