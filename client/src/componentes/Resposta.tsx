import { useState } from 'react'

import type { Turno } from '../chat/estado'

interface Props {
  turno: Turno
  ocupado: boolean
  aoRepetir: (pergunta: string) => void
}

export function Resposta({ turno, ocupado, aoRepetir }: Props) {
  const [aberto, setAberto] = useState(false)
  const { passos, tokens, aviso, ativo } = turno
  // Terminada a resposta, os passos se recolhem na linha das buscas.
  const resumo = ativo
    ? ''
    : passos
        .filter((p) => p.busca !== undefined)
        .map((p) => p.texto)
        .join(' · ')
  const mostraPassos = passos.length > 0 && (ativo || (resumo ? aberto : !!aviso))

  return (
    <div className="turno">
      <p className="pergunta">{turno.pergunta}</p>
      {resumo && (
        <button type="button" className="recolhido" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12">
            <path d="M4 2l4 4-4 4" />
          </svg>
          {resumo}
        </button>
      )}
      {mostraPassos && (
        <ol className="passos">
          {passos.map((p, i) => (
            <li key={i} className={`passo-${p.tipo}`}>
              {p.texto}
            </li>
          ))}
        </ol>
      )}
      {tokens.length > 0 && (
        <p className="texto" aria-live="polite" aria-busy={ativo}>
          {tokens.map((t, i) => (
            <span key={i}>{t}</span>
          ))}
        </p>
      )}
      {aviso && (
        <div className="aviso" role="alert">
          <p>{aviso}</p>
          <button type="button" className="botao" disabled={ocupado} onClick={() => aoRepetir(turno.pergunta)}>
            Perguntar de novo
          </button>
        </div>
      )}
    </div>
  )
}
