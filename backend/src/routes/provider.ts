// ============================================
// ScoreVision - Rotas do provedor de dados esportivos
// Proxy para a API externa via camada de provider.
// O front-end só conversa com estas rotas — a chave
// da API nunca sai do backend.
// ============================================

import { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { getProvider } from '../providers';
import { sendError } from '../utils/errors';

const idParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

const dataQuerySchema = z.object({
  data: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'data deve estar no formato YYYY-MM-DD')
    .optional(),
});

const campeonatoParamsSchema = z.object({
  campeonatoId: z.coerce.number().int().positive(),
});

const temporadaQuerySchema = z.object({
  temporada: z.coerce.number().int().min(2000).max(2100).optional(),
});

export default async function providerRoutes(fastify: FastifyInstance) {
  // Jogos ao vivo (estilo Sofascore)
  fastify.get('/api/jogos/ao-vivo', async (_request, reply) => {
    const provider = getProvider();
    const resultado = await provider.getJogosAoVivo();

    if (resultado.dados === null) {
      return sendError(reply, 503, resultado.erro || 'Dados ao vivo indisponíveis');
    }

    return reply.send({ jogos: resultado.dados, stale: resultado.stale });
  });

  // Jogos por data
  fastify.get('/api/jogos/por-data', async (request: FastifyRequest, reply) => {
    const { data } = dataQuerySchema.parse(request.query);
    const hoje = new Date().toISOString().split('T')[0];
    const provider = getProvider();
    const resultado = await provider.getJogosPorData(data || hoje);

    if (resultado.dados === null) {
      return sendError(reply, 503, resultado.erro || 'Jogos não disponíveis');
    }

    return reply.send({ jogos: resultado.dados, data: data || hoje, stale: resultado.stale });
  });

  // Detalhes de uma partida
  fastify.get('/api/jogos/:id', async (request: FastifyRequest<{ Params: { id: string } }>, reply) => {
    const { id } = idParamsSchema.parse(request.params);
    const provider = getProvider();
    const resultado = await provider.getDetalhesJogo(id);

    if (resultado.dados === null) {
      return sendError(reply, resultado.stale ? 503 : 404, resultado.erro || 'Partida não encontrada');
    }

    return reply.send({ jogo: resultado.dados, stale: resultado.stale });
  });

  // Pacote completo da partida (jogo + eventos + estatísticas + escalações)
  fastify.get('/api/jogos/:id/completo', async (request: FastifyRequest<{ Params: { id: string } }>, reply) => {
    const { id } = idParamsSchema.parse(request.params);
    const provider = getProvider();

    const [jogo, eventos, estatisticas, escalacoes] = await Promise.all([
      provider.getDetalhesJogo(id),
      provider.getEventos(id),
      provider.getEstatisticas(id),
      provider.getEscalacoes(id),
    ]);

    if (jogo.dados === null) {
      return sendError(reply, 404, jogo.erro || 'Partida não encontrada');
    }

    return reply.send({
      jogo: jogo.dados,
      eventos: eventos.dados ?? [],
      estatisticas: estatisticas.dados ?? [],
      escalacoes: escalacoes.dados ?? [],
      stale: jogo.stale || eventos.stale || estatisticas.stale || escalacoes.stale,
    });
  });

  // Eventos de uma partida
  fastify.get('/api/jogos/:id/eventos', async (request: FastifyRequest<{ Params: { id: string } }>, reply) => {
    const { id } = idParamsSchema.parse(request.params);
    const provider = getProvider();
    const resultado = await provider.getEventos(id);

    if (resultado.dados === null) {
      return sendError(reply, 503, resultado.erro || 'Eventos indisponíveis');
    }

    return reply.send({ eventos: resultado.dados, stale: resultado.stale });
  });

  // Estatísticas de uma partida
  fastify.get('/api/jogos/:id/estatisticas', async (request: FastifyRequest<{ Params: { id: string } }>, reply) => {
    const { id } = idParamsSchema.parse(request.params);
    const provider = getProvider();
    const resultado = await provider.getEstatisticas(id);

    if (resultado.dados === null) {
      return sendError(reply, 503, resultado.erro || 'Estatísticas indisponíveis');
    }

    return reply.send({ estatisticas: resultado.dados, stale: resultado.stale });
  });

  // Escalações de uma partida
  fastify.get('/api/jogos/:id/escalacoes', async (request: FastifyRequest<{ Params: { id: string } }>, reply) => {
    const { id } = idParamsSchema.parse(request.params);
    const provider = getProvider();
    const resultado = await provider.getEscalacoes(id);

    if (resultado.dados === null) {
      return sendError(reply, 503, resultado.erro || 'Escalações indisponíveis');
    }

    return reply.send({ escalacoes: resultado.dados, stale: resultado.stale });
  });

  // Classificação de um campeonato
  fastify.get('/api/classificacao/:campeonatoId', async (
    request: FastifyRequest<{ Params: { campeonatoId: string }; Querystring: { temporada?: string } }>,
    reply
  ) => {
    const { campeonatoId } = campeonatoParamsSchema.parse(request.params);
    const { temporada } = temporadaQuerySchema.parse(request.query);
    const provider = getProvider();
    const resultado = await provider.getClassificacao(campeonatoId, temporada);

    if (resultado.dados === null) {
      return sendError(reply, 503, resultado.erro || 'Classificação indisponível');
    }

    return reply.send({ classificacoes: resultado.dados, stale: resultado.stale });
  });
}
