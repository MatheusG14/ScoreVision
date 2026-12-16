// ============================================
// Testes do formato padrão de erros da API
// ============================================

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { z } from 'zod';
import { registerErrorHandler } from '../errorHandler';
import { sendError } from '../utils/errors';

function buildApp() {
  const app = Fastify({ logger: false });
  registerErrorHandler(app);

  const schema = z.object({ q: z.string().min(1), limit: z.coerce.number().max(50).default(10) });

  app.get('/validate', async (request) => schema.parse(request.query));
  app.get('/boom', async () => {
    throw new Error('segredo interno: senha do banco');
  });
  app.get('/missing', async (_request, reply) => sendError(reply, 404, 'Partida não encontrada'));
  return app;
}

describe('Tratamento de erros da API', () => {
  test('ZodError vira 400 com mensagem útil (não 500)', async () => {
    const app = buildApp();
    const res = await app.inject({ method: 'GET', url: '/validate?limit=99' });
    assert.equal(res.statusCode, 400);
    const body = res.json();
    assert.equal(body.error.statusCode, 400);
    assert.match(body.error.message, /Parâmetros inválidos/);
    assert.match(body.error.message, /q/);
    assert.ok(Array.isArray(body.error.details) && body.error.details.length === 2);
    await app.close();
  });

  test('entrada válida passa normalmente', async () => {
    const app = buildApp();
    const res = await app.inject({ method: 'GET', url: '/validate?q=flamengo' });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json(), { q: 'flamengo', limit: 10 });
    await app.close();
  });

  test('erro inesperado vira 500 sem vazar detalhes internos', async () => {
    const app = buildApp();
    const res = await app.inject({ method: 'GET', url: '/boom' });
    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.json(), {
      error: { message: 'Erro interno do servidor', statusCode: 500 },
    });
    assert.ok(!res.body.includes('segredo'));
    await app.close();
  });

  test('sendError e rota inexistente usam o mesmo formato', async () => {
    const app = buildApp();
    const a = await app.inject({ method: 'GET', url: '/missing' });
    assert.equal(a.statusCode, 404);
    assert.deepEqual(a.json(), { error: { message: 'Partida não encontrada', statusCode: 404 } });

    const b = await app.inject({ method: 'GET', url: '/nao-existe' });
    assert.equal(b.statusCode, 404);
    assert.deepEqual(b.json(), { error: { message: 'Rota não encontrada', statusCode: 404 } });
    await app.close();
  });
});
