// ============================================
// Entrypoint das Cloud Functions do ScoreVision
// ============================================

export { syncJogos, syncClassificacoes } from './sync'
export { gerarAnalise } from './analise'
export { onUserCreate, onUserSignedIn, onUserDelete } from './triggers'
export { notificarJogoAtualizado } from './notificacoes'
