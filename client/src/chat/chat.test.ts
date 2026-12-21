import { describe, expect, it } from 'vitest'

import { INICIAL, reduzir, type EstadoChat } from './estado'
import type { EventoChat, Personagem } from './eventos'
import { lerSSE } from './stream'

const p = (nome: string): Personagem => ({
  nome, status: 'Alive', especie: 'Human', genero: 'Male', origem: 'unknown', localizacao: 'unknown', total_episodios: 1, imagem: `${nome}.jpeg`,
})
const inicio: EventoChat = { event: 'on_chat_model_start', data: {} }
const token = (t: string): EventoChat => ({ event: 'on_chat_model_stream', data: { token: t } })
const chama: EventoChat = { event: 'on_chat_model_end', data: { content: '', tool_calls: [{ name: 'buscar_personagem', args: {} }] } }
const escreveu: EventoChat = { event: 'on_chat_model_end', data: { content: 'x', tool_calls: [] } }
const busca = (nome: string): EventoChat => ({ event: 'on_tool_start', data: { name: 'buscar_personagem', input: { nome } } })
const saida = (output: string): EventoChat => ({ event: 'on_tool_end', data: { name: 'buscar_personagem', output } })
const achou = (...nomes: string[]) => saida(JSON.stringify({ total: nomes.length, personagens: nomes.map(p) }))

const fim = { tipo: 'concluir' } as const

const rodar = (eventos: (EventoChat | typeof fim)[], de: EstadoChat = INICIAL) =>
  eventos.reduce(
    (s, e) => reduzir(s, 'tipo' in e ? e : { tipo: 'evento', evento: e }),
    reduzir(de, { tipo: 'perguntar', texto: 'oi' }),
  )
const passos = (s: EstadoChat) => s.turnos.at(-1)!.passos.map((x) => x.texto)

describe('reduzir', () => {
  it('mostra o personagem e os passos de uma busca', () => {
    const s = rodar([inicio, chama, busca('Rick'), achou('Rick', 'Rick 2'), inicio, token('É '), token('ele'), escreveu, fim])
    expect(s).toMatchObject({ fase: 'escrevendo', ocupado: false })
    expect(s.achados).toHaveLength(2)
    expect(passos(s)).toEqual(['Leu a pergunta', 'Buscou “Rick”: 2 resultados', 'Escreveu a resposta'])
    expect(s.turnos[0].tokens.join('')).toBe('É ele')
  })

  it('mantém o personagem quando a continuação não chama a tool', () => {
    const antes = rodar([inicio, chama, busca('Rick'), achou('Rick'), inicio, escreveu, fim])
    const s = rodar([inicio, token('51'), escreveu, fim], antes)
    expect(s.achados[0].nome).toBe('Rick')
    expect(passos(s)).toEqual(['Leu a pergunta', 'Escreveu a resposta'])
  })

  it('tira o personagem anterior quando começa outra busca', () => {
    const antes = rodar([inicio, chama, busca('Rick'), achou('Rick'), inicio, escreveu, fim])
    expect(rodar([inicio, chama, busca('Morty')], antes).achados).toEqual([])
  })

  it('casa buscas em paralelo que terminam fora de ordem', () => {
    const s = rodar([inicio, chama, busca('Rick'), busca('Morty'), achou('Morty'), achou('Rick')])
    expect(passos(s)).toEqual(['Leu a pergunta', 'Buscou “Rick”: 1 resultado', 'Buscou “Morty”: 1 resultado'])
    expect(s.achados).toHaveLength(2)
  })

  it('distingue nome inexistente de API fora do ar', () => {
    const base = [inicio, chama, busca('Zed')]
    expect(rodar([...base, saida("Nenhum personagem encontrado com o nome 'Zed'.")]).fase).toBe('vazio')
    expect(rodar([...base, saida('A API do Rick and Morty está indisponível no momento.')]).fase).toBe('falha')
  })

  it('no erro, guarda o texto recebido e libera o envio', () => {
    const s = rodar([inicio, token('Meia'), { event: 'erro', data: { mensagem: 'Falhou' } }])
    expect(s).toMatchObject({ fase: 'falha', ocupado: false })
    expect(s.turnos[0]).toMatchObject({ tokens: ['Meia'], aviso: 'Falhou', ativo: false })
  })

  it('ignora eventos atrasados depois de parar e volta ao zero no novo chat', () => {
    const parado = reduzir(rodar([inicio]), { tipo: 'parar' })
    expect(reduzir(parado, { tipo: 'evento', evento: token('x') })).toBe(parado)
    expect(reduzir(parado, { tipo: 'novo' })).toBe(INICIAL)
  })
})

describe('lerSSE', () => {
  const sse = ': ping\n\nevent: on_chat_model_stream\ndata: {"token":"olá\\n"}\n\nevent: on_chat_model_start\ndata: {}\n\n'
  for (const [nome, texto] of [['\\n', sse], ['\\r\\n', sse.replaceAll('\n', '\r\n')]]) {
    it(`remonta eventos partidos em qualquer ponto (${nome})`, async () => {
      for (const tamanho of [1, 2, 7, 1000]) {
        const partes = async function* () {
          for (let i = 0; i < texto.length; i += tamanho) yield texto.slice(i, i + tamanho)
        }
        const lidos = []
        for await (const e of lerSSE(partes())) lidos.push(e)
        expect(lidos).toEqual([token('olá\n'), inicio])
      }
    })
  }
})
