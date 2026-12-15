import type { EstadoChat } from '../chat/estado'
import type { Personagem } from '../chat/eventos'
import { Portal } from './Portal'

const PT: Record<string, string> = {
  Alive: 'Vivo',
  Dead: 'Morto',
  unknown: 'Desconhecido',
  Human: 'Humano',
  Alien: 'Alienígena',
  Humanoid: 'Humanoide',
  Robot: 'Robô',
  Animal: 'Animal',
  Male: 'Masculino',
  Female: 'Feminino',
  Genderless: 'Sem gênero',
}

const traduzir = (valor: string) => PT[valor] ?? valor
const lugar = (valor: string) => (valor === 'unknown' ? 'Desconhecida' : valor)

function resumo({ especie, status, genero }: Personagem) {
  const vida = status === 'unknown' ? 'status desconhecido' : traduzir(status).toLowerCase()
  const flexao = (s: string) => (genero === 'Female' ? s.replace(/(uman|viv|mort)o$/, '$1a') : s)
  return `${especie === 'unknown' ? 'Espécie desconhecida' : flexao(traduzir(especie))}, ${flexao(vida)}`
}

interface Props {
  estado: EstadoChat
  aoSelecionar: (indice: number) => void
}

export function Palco({ estado, aoSelecionar }: Props) {
  const { fase, status, achados, selecionado } = estado
  const personagem = achados[selecionado]

  return (
    <section className="palco" aria-label="Personagem">
      <Portal fase={fase} imagem={personagem?.imagem} />
      <div className="ficha">
        <p role="status" className="ficha-titulo">
          {personagem?.nome ?? status}
        </p>
        {personagem && (
          <>
            <p className="ficha-resumo">{resumo(personagem)}</p>
            <dl className="ficha-dados">
              <div>
                <dt>Origem</dt>
                <dd>{lugar(personagem.origem)}</dd>
              </div>
              <div>
                <dt>Localização atual</dt>
                <dd>{lugar(personagem.localizacao)}</dd>
              </div>
              <div>
                <dt>Gênero</dt>
                <dd>{traduzir(personagem.genero)}</dd>
              </div>
              <div>
                <dt>Episódios</dt>
                <dd>{personagem.total_episodios}</dd>
              </div>
            </dl>
          </>
        )}
        {achados.length > 1 && (
          <div className="versoes" role="group" aria-label="Resultados da busca">
            {achados.map((p, i) => {
              const rotulo = `${p.nome}, ${lugar(p.origem)}`
              return (
                <button
                  key={`${i}-${p.imagem}`}
                  type="button"
                  aria-label={rotulo}
                  title={rotulo}
                  aria-pressed={i === selecionado}
                  onClick={() => aoSelecionar(i)}
                >
                  <img src={p.imagem} alt="" />
                </button>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
