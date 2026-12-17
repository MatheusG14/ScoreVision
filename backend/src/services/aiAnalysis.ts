// ============================================
// ScoreVision - Análise de partidas por IA
// Proxy seguro: a chave da Anthropic fica só no
// backend. Resposta em JSON estruturado, com
// cache, rate limit e fallback por template.
// ============================================

import pino from 'pino';
import { getJSON, setJSON, incr, expire } from '../db/redis';
import { getProvider } from '../providers';
import { getMatchById } from '../db/models/matches';
import type {
  JogoNormalizado,
  EventoNormalizado,
  EstatisticaNormalizada,
  EscalacaoNormalizada,
} from '../providers/types';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
const AI_ANALYSIS_ENABLED = process.env.AI_ANALYSIS_ENABLED !== 'false';
const TIMEOUT_MS = parseInt(process.env.AI_ANALYSIS_TIMEOUT_MS || '8000');
const CACHE_TTL_VIVO = 300;   // 5 min durante o jogo
const CACHE_TTL_FINAL = 3600; // 1h após o fim
const DAILY_LIMIT = parseInt(process.env.AI_ANALYSIS_DAILY_LIMIT || '30');

export interface AnaliseJogo {
  resumo: string;
  pontos_chave: string[];
  melhor_casa: string[];
  melhor_fora: string[];
  probabilidades: {
    vitoria_casa: number;
    empate: number;
    vitoria_fora: number;
    confianca: 'baixa' | 'media' | 'alta';
    fatores: string[];
  } | null;
  momento: 'pre_jogo' | 'ao_vivo' | 'pos_jogo';
  base_dados: string[];
  atualizado_em: string;
}

export interface RespostaPergunta {
  resposta: string;
  pontos_chave: string[];
  base_dados: string[];
  atualizado_em: string;
}

const SISTEMA = `Você é um analista de futebol. Use SOMENTE os dados fornecidos no contexto.
Se um dado não existir, diga que não há informação. NUNCA invente estatísticas,
placares ou jogadores. Responda em português do Brasil, de forma objetiva e
acessível. Não faça recomendação de apostas.
Responda APENAS com JSON válido no formato solicitado.`;

function momentoDoJogo(jogo: JogoNormalizado): AnaliseJogo['momento'] {
  if (jogo.status === 'FINALIZADO' || jogo.status === 'CANCELADO' || jogo.status === 'ADIADO') return 'pos_jogo';
  if (jogo.status === 'AGENDADO') return 'pre_jogo';
  return 'ao_vivo';
}

function contextoJogo(
  jogo: JogoNormalizado,
  eventos: EventoNormalizado[],
  estatisticas: EstatisticaNormalizada[],
  escalacoes: EscalacaoNormalizada[]
): string {
  const stats = estatisticas
    .map((s) => `- ${s.nome}: ${s.casa ?? '—'} x ${s.fora ?? '—'}`)
    .join('\n');
  const evs = eventos
    .slice(-20)
    .map((e) => `- ${e.minuto}' ${e.tipo}${e.jogador ? ` — ${e.jogador}` : ''}${e.timeNome ? ` (${e.timeNome})` : ''}`)
    .join('\n');
  const esc = escalacoes
    .map((e) => `- ${e.timeNome ?? e.timeId}: formação ${e.formacao ?? '?'}, técnico ${e.tecnico ?? '?'}`)
    .join('\n');

  return `PARTIDA: ${jogo.casa.nome} ${jogo.placarCasa ?? ''} x ${jogo.placarFora ?? ''} ${jogo.fora.nome}
Campeonato: ${jogo.campeonatoNome ?? jogo.campeonatoId} | Rodada: ${jogo.rodada ?? '?'} | Status: ${jogo.status}${jogo.minuto ? ` ${jogo.minuto}'` : ''}
Data: ${jogo.data} | Estádio: ${jogo.estadio ?? '?'}

EVENTOS RECENTES:
${evs || '(sem eventos)'}

ESTATÍSTICAS:
${stats || '(sem estatísticas)'}

ESCALAÇÕES:
${esc || '(sem escalações)'}`;
}

async function chamarAnthropic(prompt: string, maxTokens = 900): Promise<string | null> {
  if (!AI_ANALYSIS_ENABLED || !ANTHROPIC_API_KEY) return null;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        max_tokens: maxTokens,
        system: SISTEMA,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) {
      logger.warn({ status: res.status }, 'Anthropic respondeu com erro');
      return null;
    }
    const data = (await res.json()) as { content: Array<{ text: string }> };
    return data.content?.[0]?.text?.trim() || null;
  } catch (e) {
    logger.warn({ err: e }, 'Falha ao chamar Anthropic');
    return null;
  } finally {
    clearTimeout(t);
  }
}

function parseJson<T>(texto: string | null): T | null {
  if (!texto) return null;
  const limpo = texto.replace(/```json|```/g, '').trim();
  try {
    return JSON.parse(limpo) as T;
  } catch {
    const ini = limpo.indexOf('{');
    const fim = limpo.lastIndexOf('}');
    if (ini >= 0 && fim > ini) {
      try { return JSON.parse(limpo.slice(ini, fim + 1)) as T; } catch { /* noop */ }
    }
    return null;
  }
}

/** Gera análise de uma partida. Usa cache por jogo+momento. */
export async function analisarJogo(jogoId: number): Promise<{ analise: AnaliseJogo | null; fonte: 'ia' | 'template' | 'cache'; erro?: string }> {
  const provider = getProvider();
  // O front envia o id interno do banco; o provedor espera o api_id da API-Football.
  // Resolve o api_id quando a partida está cadastrada; senão usa o valor recebido.
  let apiMatchId = jogoId;
  try {
    const interna = await getMatchById(jogoId);
    if (interna?.api_id) apiMatchId = interna.api_id;
  } catch { /* segue com o id recebido */ }

  const jogoRes = await provider.getDetalhesJogo(apiMatchId);
  if (!jogoRes.dados) return { analise: null, fonte: 'template', erro: jogoRes.erro || 'Partida não encontrada' };
  const jogo = jogoRes.dados;
  const momento = momentoDoJogo(jogo);

  const cacheKey = `ia:analise:${jogoId}:${momento}`;
  const cached = await getJSON<AnaliseJogo>(cacheKey);
  if (cached) return { analise: cached, fonte: 'cache' };

  const [eventos, stats, escalacoes] = await Promise.all([
    provider.getEventos(apiMatchId),
    provider.getEstatisticas(apiMatchId),
    provider.getEscalacoes(apiMatchId),
  ]);

  const contexto = contextoJogo(
    jogo,
    eventos.dados ?? [],
    stats.dados ?? [],
    escalacoes.dados ?? []
  );

  const schema = `{"resumo": "2-3 frases", "pontos_chave": ["..."], "melhor_casa": ["..."], "melhor_fora": ["..."], "probabilidades": {"vitoria_casa": 0-100, "empate": 0-100, "vitoria_fora": 0-100, "confianca": "baixa|media|alta", "fatores": ["..."]} ou null se não houver dados, "momento": "${momento}"}`;

  const prompt = `Analise esta partida de futebol e responda em JSON com este formato exato:
${schema}

Regras: probabilidades devem somar ~100 e refletir APENAS os dados (classificação implícita, placar atual, estatísticas). Se for pré-jogo e não houver estatísticas, retorne probabilidades: null e explique a falta de dados em pontos_chave. Não invente nada.

${contexto}`;

  const texto = await chamarAnthropic(prompt);
  let analise = parseJson<AnaliseJogo>(texto);

  if (!analise) {
    analise = analiseTemplate(jogo, eventos.dados ?? [], stats.dados ?? []);
    await setJSON(cacheKey, analise, momento === 'ao_vivo' ? CACHE_TTL_VIVO : CACHE_TTL_FINAL);
    return { analise, fonte: 'template' };
  }

  // Normaliza campos que a IA pode ter omitido
  analise = {
    resumo: analise.resumo || 'Análise indisponível.',
    pontos_chave: Array.isArray(analise.pontos_chave) ? analise.pontos_chave.slice(0, 6) : [],
    melhor_casa: Array.isArray(analise.melhor_casa) ? analise.melhor_casa.slice(0, 4) : [],
    melhor_fora: Array.isArray(analise.melhor_fora) ? analise.melhor_fora.slice(0, 4) : [],
    probabilidades: analise.probabilidades ?? null,
    momento,
    base_dados: ['placar', 'eventos', 'estatísticas', 'escalações'].filter((_, i) =>
      [jogo.placarCasa !== null, (eventos.dados ?? []).length > 0, (stats.dados ?? []).length > 0, (escalacoes.dados ?? []).length > 0][i]
    ),
    atualizado_em: new Date().toISOString(),
  };

  await setJSON(cacheKey, analise, momento === 'ao_vivo' ? CACHE_TTL_VIVO : CACHE_TTL_FINAL);
  return { analise, fonte: 'ia' };
}

/** Responde uma pergunta livre sobre futebol usando contexto dos jogos do dia. */
export async function responderPergunta(pergunta: string): Promise<{ resposta: RespostaPergunta | null; erro?: string }> {
  const provider = getProvider();
  const hoje = new Date().toISOString().split('T')[0];
  const jogosRes = await provider.getJogosPorData(hoje);
  const jogos = (jogosRes.dados ?? []).slice(0, 30);

  const lista = jogos
    .map((j) => `- ${j.casa.nome} ${j.placarCasa ?? 'x'} x ${j.placarFora ?? ''} ${j.fora.nome} | ${j.status}${j.minuto ? ` ${j.minuto}'` : ''} | ${j.campeonatoNome ?? ''}`)
    .join('\n');

  const prompt = `Pergunta do usuário: "${pergunta}"

Jogos de hoje (${hoje}) disponíveis:
${lista || '(nenhum jogo hoje)'}

Responda em JSON: {"resposta": "texto objetivo em PT-BR", "pontos_chave": ["..."], "base_dados": ["jogos de hoje"]}`;

  const texto = await chamarAnthropic(prompt, 500);
  const parsed = parseJson<RespostaPergunta>(texto);
  if (parsed?.resposta) {
    return {
      resposta: {
        resposta: parsed.resposta,
        pontos_chave: Array.isArray(parsed.pontos_chave) ? parsed.pontos_chave.slice(0, 5) : [],
        base_dados: ['jogos de hoje'],
        atualizado_em: new Date().toISOString(),
      },
    };
  }

  // Fallback: resposta baseada nos dados, sem IA
  const aoVivo = jogos.filter((j) => j.status === 'AO_VIVO' || j.status === 'INTERVALO');
  const resposta = aoVivo.length > 0
    ? `Hoje há ${aoVivo.length} jogo(s) ao vivo. ${aoVivo.slice(0, 3).map((j) => `${j.casa.nome} ${j.placarCasa}x${j.placarFora} ${j.fora.nome}`).join('; ')}.`
    : jogos.length > 0
      ? `Hoje há ${jogos.length} jogos programados. Nenhum ao vivo no momento.`
      : 'Não encontrei dados de jogos para hoje. Tente novamente mais tarde.';

  return {
    resposta: {
      resposta,
      pontos_chave: aoVivo.slice(0, 3).map((j) => `${j.casa.nome} ${j.placarCasa}x${j.placarFora} ${j.fora.nome} (${j.minuto ?? '?'}')`),
      base_dados: ['jogos de hoje'],
      atualizado_em: new Date().toISOString(),
    },
  };
}

/** Fallback determinístico quando a IA está indisponível */
function analiseTemplate(
  jogo: JogoNormalizado,
  eventos: EventoNormalizado[],
  stats: EstatisticaNormalizada[]
): AnaliseJogo {
  const momento = momentoDoJogo(jogo);
  const golsCasa = eventos.filter((e) => e.tipo === 'GOL' && e.timeId === jogo.casa.id).length;
  const golsFora = eventos.filter((e) => e.tipo === 'GOL' && e.timeId === jogo.fora.id).length;
  const finalizacoes = stats.find((s) => s.chave === 'finalizacoes' || s.chave === 'shots');
  const posse = stats.find((s) => s.chave === 'posse');

  let resumo: string;
  if (momento === 'pos_jogo') {
    resumo = `Partida finalizada: ${jogo.casa.nome} ${jogo.placarCasa ?? 0} x ${jogo.placarFora ?? 0} ${jogo.fora.nome}. ` +
      (jogo.placarCasa === jogo.placarFora ? 'Empate em jogo disputado.' : `Vitória de ${Number(jogo.placarCasa) > Number(jogo.placarFora) ? jogo.casa.nome : jogo.fora.nome}.`);
  } else if (momento === 'ao_vivo') {
    resumo = `Jogo em andamento (${jogo.minuto ?? '?'}'): ${jogo.casa.nome} ${jogo.placarCasa ?? 0} x ${jogo.placarFora ?? 0} ${jogo.fora.nome}. ` +
      (golsCasa + golsFora > 0 ? `${golsCasa + golsFora} gols registrados até agora.` : 'Sem gols até o momento.');
  } else {
    resumo = `Partida agendada entre ${jogo.casa.nome} e ${jogo.fora.nome} para ${new Date(jogo.data).toLocaleString('pt-BR')}.`;
  }

  return {
    resumo,
    pontos_chave: [
      ...(posse ? [`Posse de bola: ${posse.casa}% x ${posse.fora}%`] : []),
      ...(finalizacoes ? [`Finalizações: ${finalizacoes.casa} x ${finalizacoes.fora}`] : []),
      ...(eventos.length > 0 ? [`${eventos.length} eventos registrados (gols, cartões, substituições)`] : []),
    ].slice(0, 4),
    melhor_casa: [],
    melhor_fora: [],
    probabilidades: null,
    momento,
    base_dados: ['placar', 'eventos', 'estatísticas'].filter((_, i) =>
      [jogo.placarCasa !== null, eventos.length > 0, stats.length > 0][i]
    ),
    atualizado_em: new Date().toISOString(),
  };
}

/** Rate limit simples por IP: máx. DAILY_LIMIT análises/dia */
export async function verificarLimiteIA(ip: string): Promise<boolean> {
  const hoje = new Date().toISOString().split('T')[0];
  const key = `ia:rate:${ip}:${hoje}`;
  const count = await incr(key);
  if (count === 1) await expire(key, 90000); // ~25h
  return count <= DAILY_LIMIT;
}
