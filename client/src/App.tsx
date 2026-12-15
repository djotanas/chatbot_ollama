import { useLayoutEffect, useRef, useState, type SubmitEvent } from 'react'

import { useChat } from './chat/useChat'
import { Palco } from './componentes/Palco'
import { Resposta } from './componentes/Resposta'

const avatar = (id: number) => `https://rickandmortyapi.com/api/character/avatar/${id}.jpeg`

const PERGUNTAS_FIXAS = [
  { texto: 'Quem é Rick Sanchez?', imagem: avatar(1) },
  { texto: 'Onde está Birdperson agora?', imagem: avatar(47) },
  { texto: 'Evil Morty está vivo?', imagem: avatar(118) },
]

export function App() {
  const { estado, perguntar, parar, novoChat, selecionar } = useChat()
  const [rascunho, setRascunho] = useState('')
  const conversa = useRef<HTMLDivElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const noFim = useRef(true)
  const { turnos, ocupado } = estado

  // Acompanha os tokens, a menos que a pessoa tenha subido para reler.
  useLayoutEffect(() => {
    const el = conversa.current
    if (el && noFim.current) el.scrollTop = el.scrollHeight
  }, [turnos])

  const enviar = (texto: string) => {
    noFim.current = true
    void perguntar(texto)
  }

  const aoEnviar = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (ocupado || !rascunho.trim()) return
    enviar(rascunho)
    setRascunho('')
  }

  const recomecar = () => {
    novoChat()
    setRascunho('')
    campo.current?.focus()
  }

  return (
    <div className="app">
      <Palco estado={estado} aoSelecionar={selecionar} />

      <main>
        <header>
          <p>Chatbot Rick and Morty</p>
          <button type="button" className="botao" onClick={recomecar}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
              <path d="M8 2v12M2 8h12" />
            </svg>
            Novo chat
          </button>
        </header>

        <div
          ref={conversa}
          className="conversa"
          onScroll={({ currentTarget: el }) => {
            noFim.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48
          }}
        >
          {turnos.length === 0 ? (
            <div className="inicio">
              <div>
                <h1>De quem você quer saber?</h1>
                <p>Diga o nome de um personagem da série. Eu busco na Rick and Morty API e respondo só com o que ela retornar.</p>
              </div>
              <div className="fixas">
                {PERGUNTAS_FIXAS.map(({ texto, imagem }) => (
                  <button key={texto} type="button" onClick={() => enviar(texto)}>
                    <img src={imagem} alt="" />
                    {texto}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="turnos">
              {turnos.map((t) => (
                <Resposta key={t.id} turno={t} ocupado={ocupado} aoRepetir={enviar} />
              ))}
            </div>
          )}
        </div>

        <form onSubmit={aoEnviar}>
          <div className="compositor">
            <label htmlFor="pergunta">Pergunta sobre um personagem</label>
            <input
              ref={campo}
              id="pergunta"
              autoComplete="off"
              placeholder="Nome do personagem"
              value={rascunho}
              onChange={(e) => setRascunho(e.target.value)}
            />
            {ocupado ? (
              <button key="parar" type="button" className="botao parar" onClick={parar}>
                Parar
              </button>
            ) : (
              <button key="enviar" type="submit" className="botao enviar">
                Enviar
              </button>
            )}
          </div>
        </form>
      </main>
    </div>
  )
}
