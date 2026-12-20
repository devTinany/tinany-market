import api from './api'

export function urlImagem(nome: string) {
  return `${api.defaults.baseURL}/uploads/${nome}`
}

export async function enviarImagem(modulo: 'produtos' | 'categorias', id: number, ficheiro: File) {
  await api.put(`/${modulo}/${id}/imagem`, ficheiro, { headers: { 'Content-Type': ficheiro.type } })
}

export async function removerImagem(modulo: 'produtos' | 'categorias', id: number) {
  await api.delete(`/${modulo}/${id}/imagem`)
}
