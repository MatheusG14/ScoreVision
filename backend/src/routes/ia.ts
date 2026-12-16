// ============================================
// ScoreVision - Rotas de Análise por IA
// POST /api/ia/analise — análise de jogo ou
// pergunta livre. Chave da IA só no backend.
// ============================================

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { analisarJogo, responderPergunta, verificarLimiteIA } from '../services/aiAnalysis';
import { sendError } from '../utils/errors';

const analiseSchema = z.object({
  tipo: z.enum(['jogo', 'pergunta']),
  jogoId: z.coerce.number().int().positive().optional(),
  pergunta: z.string().min(3).max(300).optional(),
}).refine((d) => (d.tipo === 'jogo' ? !!d.jogoId : !!d.pergunta), {
  message: 'Informe jogoId (tipo=jogo) ou pergunta (tipo=pergunta)',
});

export default async function iaRoutes(fastify: FastifyInstance) {
  fastify.post('/api/ia/analise', async (request, reply) => {
    const parsed = analiseSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(reply, 400, parsed.error.issues[0]?.message || 'Dados inválidos');
    }

    const ip = request.ip || 'desconhecido';
    const dentroDoLimite = await verificarLimiteIA(ip);
    if (!dentroDoLimite) {
      return sendError(reply, 429, 'Limite diário de análises atingido. Tente novamente amanhã.');
    }

    try {
      if (parsed.data.tipo === 'jogo' && parsed.data.jogoId) {
        const { analise, fonte, erro } = await analisarJogo(parsed.data.jogoId);
        if (!analise) {
          return sendError(reply, 404, erro || 'Partida não encontrada');
        }
        return reply.send({ analise, fonte });
      }

      const { resposta, erro } = await responderPergunta(parsed.data.pergunta!);
      if (!resposta) {
        return sendError(reply, 503, erro || 'IA indisponível no momento');
      }
      return reply.send({ resposta, fonte: 'ia' });
    } catch (e) {
      request.log.error(e, 'Erro ao gerar análise de IA');
      return sendError(reply, 503, 'Não foi possível gerar a análise. Tente novamente.');
    }
  });
}
