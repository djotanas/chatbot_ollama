import { useCallback, useEffect, useReducer, useRef } from 'react'

import { INICIAL, reduzir } from './estado'
import { conversar } from './stream'

export function useChat() {
  const [estado, despachar] = useReducer(reduzir, INICIAL)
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
    despachar({ tipo: 'perguntar', texto })

    const falhar = (mensagem: string) => despachar({ tipo: 'evento', evento: { event: 'erro', data: { mensagem } } })
    try {
      for await (const evento of conversar(texto, controle.signal)) {
        if (controle.signal.aborted) return
        despachar({ tipo: 'evento', evento })
      }
      // Stream fechado sem erro: a resposta acabou. Queda de conexão cai no catch.
      if (!controle.signal.aborted) despachar({ tipo: 'concluir' })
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
    despachar({ tipo: 'novo' })
  }, [cancelar])

  const selecionar = useCallback((indice: number) => despachar({ tipo: 'selecionar', indice }), [])

  return { estado, perguntar, parar, novoChat, selecionar }
}
