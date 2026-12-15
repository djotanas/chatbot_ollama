import type { Fase } from '../chat/estado'

type Curva = (t: number) => [angulo: number, raio: number]

const VOLTA = Math.PI * 2

const tracar = (curva: Curva, pontos: number) =>
  Array.from({ length: pontos }, (_, i) => {
    const [a, r] = curva(i / pontos)
    return `${i ? 'L' : 'M'}${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`
  }).join('')

const mancha = (raio: number, onda: number, lobos: number) =>
  tracar((t) => [t * VOLTA, raio + onda * Math.sin(lobos * t * VOLTA) + onda * 0.5 * Math.sin(3 * t * VOLTA + 1)], 140) + 'Z'

const BORDA = mancha(176, 9, 9)
const MIOLO = mancha(138, 8, 7)
const ESPIRAL = [0, VOLTA / 3, (VOLTA * 2) / 3].map((inicio) => tracar((t) => [inicio + t * 3.6, 14 + t * 138], 40)).join('')

const ESCALA: Record<Fase, number> = { ocioso: 0.55, lendo: 0.68, buscando: 1, achou: 1, escrevendo: 1, vazio: 0.3, falha: 0.5 }
const RITMO: Partial<Record<Fase, string>> = { lendo: 'rapido', buscando: 'rapido', falha: 'parado' }

export function Portal({ fase, imagem }: { fase: Fase; imagem?: string }) {
  return (
    <div className={`portal ${RITMO[fase] ?? ''} ${fase === 'falha' ? 'portal-falha' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 400 400" style={{ transform: `scale(${imagem ? 1 : ESCALA[fase]})` }}>
        <path className="gira portal-borda" d={BORDA} />
        <path className="volta portal-miolo" d={MIOLO} />
        <path className="gira portal-espiral" d={ESPIRAL} />
      </svg>
      <div className="portal-foto" style={{ transform: `scale(${imagem ? 1 : 0})` }}>
        {imagem && <img key={imagem} src={imagem} alt="" />}
      </div>
    </div>
  )
}
