import type { EventoChat, Personagem } from './eventos'

export type Fase = 'ocioso' | 'lendo' | 'buscando' | 'achou' | 'escrevendo' | 'vazio' | 'falha'

export interface Passo {
  texto: string
  tipo: 'ativo' | 'ok' | 'falha'
  /** Nome procurado, quando o passo é uma chamada da tool. */
  busca?: string
}

export interface Turno {
  id: number
  pergunta: string
  passos: Passo[]
  tokens: string[]
  aviso: string
  ativo: boolean
}

export interface EstadoChat {
  fase: Fase
  status: string
  achados: Personagem[]
  selecionado: number
  turnos: Turno[]
  ocupado: boolean
}

export type Acao =
  | { tipo: 'perguntar'; texto: string }
  | { tipo: 'evento'; evento: EventoChat }
  // O servidor não manda evento de fim: o stream fechar sem erro é o fim.
  | { tipo: 'concluir' }
  | { tipo: 'parar' }
  | { tipo: 'selecionar'; indice: number }
  | { tipo: 'novo' }

const REPOUSO = 'Chatbot'

export const INICIAL: EstadoChat = {
  fase: 'ocioso',
  status: REPOUSO,
  achados: [],
  selecionado: 0,
  turnos: [],
  ocupado: false,
}

const trocar = (passos: Passo[], i: number, novo: Partial<Passo>) =>
  passos.map((p, j) => (j === i ? { ...p, ...novo } : p))

/** A tool devolve JSON quando acha alguém e texto puro quando não acha ou a API cai. */
function lerSaida(output: string): { total: number; personagens: Personagem[] } | null {
  try {
    return JSON.parse(output)
  } catch {
    return null
  }
}

/** Os eventos não trazem run_id: com buscas em paralelo, o nome na saída diz qual terminou. */
function passoDaBusca(passos: Passo[], output: string): number {
  const abertas = (p: Passo) => p.tipo === 'ativo' && p.busca !== undefined
  const exata = passos.findIndex((p) => abertas(p) && output.toLowerCase().includes(p.busca!.toLowerCase()))
  return exata >= 0 ? exata : passos.findIndex(abertas)
}

function aplicarEvento(estado: EstadoChat, { event, data }: EventoChat): EstadoChat {
  const turno = estado.turnos.at(-1)
  if (!turno?.ativo) return estado

  const { passos } = turno
  const ultimo = passos.length - 1
  const com = (mudanca: Partial<Turno>, resto: Partial<EstadoChat> = {}): EstadoChat => ({
    ...estado,
    ...resto,
    turnos: [...estado.turnos.slice(0, -1), { ...turno, ...mudanca }],
  })

  switch (event) {
    case 'on_chat_model_start':
      if (!passos.length) {
        // O personagem anterior fica: continuações ("e em quantos episódios?") não chamam a tool.
        return com({ passos: [{ texto: 'Lendo a pergunta', tipo: 'ativo' }] }, { fase: 'lendo', status: 'Lendo a pergunta' })
      }
      return com(
        { passos: [...passos, { texto: 'Escrevendo a resposta', tipo: 'ativo' }] },
        estado.fase === 'achou' ? { fase: 'escrevendo' } : {},
      )

    case 'on_chat_model_stream': {
      const tokens = [...turno.tokens, data.token]
      if (estado.fase !== 'lendo') return com({ tokens })
      // Respondeu direto, sem passar pela tool.
      return com(
        {
          tokens,
          passos: [
            ...trocar(passos, ultimo, { texto: 'Leu a pergunta', tipo: 'ok' }),
            { texto: 'Escrevendo a resposta', tipo: 'ativo' },
          ],
        },
        { fase: estado.achados.length ? 'escrevendo' : 'ocioso', status: REPOUSO },
      )
    }

    case 'on_chat_model_end':
      if (!data.tool_calls.length) return com({ passos: trocar(passos, ultimo, { texto: 'Escreveu a resposta', tipo: 'ok' }) })
      if (ultimo === 0) return com({ passos: trocar(passos, 0, { texto: 'Leu a pergunta', tipo: 'ok' }) })
      // Ia escrever, mas decidiu buscar de novo.
      return com({ passos: passos.slice(0, -1) })

    case 'on_tool_start': {
      const busca = data.input.nome
      const primeira = !passos.some((p) => p.busca !== undefined)
      return com(
        { passos: [...passos, { texto: `Procurando “${busca}” na API`, tipo: 'ativo', busca }] },
        {
          fase: 'buscando',
          status: `Procurando “${busca}”`,
          ...(primeira && { achados: [], selecionado: 0 }),
        },
      )
    }

    case 'on_tool_end': {
      const i = passoDaBusca(passos, data.output)
      const busca = passos[i]?.busca ?? ''
      const saida = lerSaida(data.output)
      if (saida) {
        const texto = `Buscou “${busca}”: ${saida.total} ${saida.total === 1 ? 'resultado' : 'resultados'}`
        return com(
          { passos: trocar(passos, i, { texto, tipo: 'ok' }) },
          { fase: 'achou', achados: [...estado.achados, ...saida.personagens] },
        )
      }
      const fora = data.output.includes('indisponível')
      const texto = fora ? 'A API não respondeu' : `Buscou “${busca}”: nenhum resultado`
      return com(
        { passos: trocar(passos, i, { texto, tipo: 'falha' }) },
        estado.achados.length
          ? { fase: 'achou' }
          : fora
            ? { fase: 'falha', status: texto }
            : { fase: 'vazio', status: `Ninguém com o nome “${busca}”` },
      )
    }

    case 'on_tool_error': {
      const i = passos.findIndex((p) => p.tipo === 'ativo')
      return com({ passos: trocar(passos, i, { texto: 'A busca falhou', tipo: 'falha' }) }, { fase: 'falha', status: 'A busca falhou' })
    }

    case 'erro':
      return com(
        {
          aviso: data.mensagem,
          ativo: false,
          passos: passos.map((p) => (p.tipo === 'ativo' ? { ...p, texto: 'A resposta foi interrompida', tipo: 'falha' } : p)),
        },
        { ocupado: false, fase: 'falha', status: 'O portal caiu' },
      )

    default:
      return estado
  }
}

export function reduzir(estado: EstadoChat, acao: Acao): EstadoChat {
  switch (acao.tipo) {
    case 'perguntar': {
      const turno: Turno = { id: estado.turnos.length, pergunta: acao.texto, passos: [], tokens: [], aviso: '', ativo: true }
      return { ...estado, ocupado: true, turnos: [...estado.turnos, turno] }
    }
    case 'evento':
      return aplicarEvento(estado, acao.evento)
    case 'concluir': {
      const turno = estado.turnos.at(-1)
      if (!turno?.ativo) return estado
      return { ...estado, ocupado: false, turnos: [...estado.turnos.slice(0, -1), { ...turno, ativo: false }] }
    }
    case 'parar':
      return {
        ...estado,
        ocupado: false,
        fase: estado.achados.length ? 'achou' : 'ocioso',
        status: REPOUSO,
        turnos: estado.turnos.map((t) =>
          t.ativo
            ? {
                ...t,
                ativo: false,
                aviso: 'Você parou a resposta.',
                passos: t.passos.map((p) => (p.tipo === 'ativo' ? { ...p, tipo: 'falha' } : p)),
              }
            : t,
        ),
      }
    case 'selecionar':
      return { ...estado, selecionado: acao.indice }
    case 'novo':
      return INICIAL
  }
}
