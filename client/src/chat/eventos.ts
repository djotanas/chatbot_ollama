/** Contrato de POST /agent/execute. Espelha server/schemas/event_schema.py e os handlers de server/agent/adapter.py. */

export interface Personagem {
  nome: string
  status: string
  especie: string
  genero: string
  origem: string
  localizacao: string
  total_episodios: number
  imagem: string
}

export type EventoChat =
  | { event: 'on_chat_model_start'; data: object }
  | { event: 'on_chat_model_stream'; data: { token: string } }
  | { event: 'on_chat_model_end'; data: { content: string; tool_calls: { name: string; args: object }[] } }
  | { event: 'on_tool_start'; data: { name: string; input: { nome: string } } }
  | { event: 'on_tool_end'; data: { name: string; output: string } }
  | { event: 'on_tool_error'; data: { name: string; error: string } }
  | { event: 'erro'; data: { mensagem: string } }
