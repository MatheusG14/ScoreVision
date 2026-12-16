// ============================================
// ScoreVision - Comentário com IA (Anthropic Claude)
// ============================================
// Gera comentários automáticos sobre lances de futebol com cache e limites rígidos

import pino from 'pino';
import { get, set, incr } from '../db/redis';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development' ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'HH:MM:ss Z',
      ignore: 'pid,hostname',
    },
  } : undefined,
});

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
const AI_COMMENTARY_ENABLED = process.env.AI_COMMENTARY_ENABLED === 'true';
const AI_COMMENTARY_CACHE_TTL = parseInt(process.env.AI_COMMENTARY_CACHE_TTL || '86400'); // 24h
const MAX_AI_CALLS_PER_MATCH = 20; // Limite de chamadas de IA por partida

// Gerar comentário para um lance
export async function generateCommentary(
  matchData: {
    matchId?: number;
    homeTeam: string;
    awayTeam: string;
    homeScore: number;
    awayScore: number;
    minute: number;
  },
  eventData: {
    type: string;
    detail?: string;
    player?: string;
    team?: string;
    xg?: number;
  },
  eventId?: number
): Promise<string> {
  try {
    // 1. Verificar cache por ID de evento (ou fallback para chave única)
    const cacheKey = eventId
      ? `commentary:event:${eventId}`
      : `commentary:${matchData.homeTeam}-${matchData.awayTeam}-${matchData.minute}-${eventData.type}-${eventData.player || ''}`;

    const cached = await get(cacheKey);
    if (cached) {
      return cached;
    }

    // 2. Se IA não estiver habilitada ou sem API key, usar template
    if (!AI_COMMENTARY_ENABLED || !ANTHROPIC_API_KEY) {
      const templateCommentary = generateTemplateCommentary(matchData, eventData);
      await set(cacheKey, templateCommentary, AI_COMMENTARY_CACHE_TTL);
      return templateCommentary;
    }

    // 3. Verificar limite de chamadas de IA por partida
    if (matchData.matchId) {
      const countKey = `match:${matchData.matchId}:ai_commentary_count`;
      const currentCount = await incr(countKey);
      if (currentCount > MAX_AI_CALLS_PER_MATCH) {
        logger.info({ matchId: matchData.matchId, currentCount }, 'Limite de comentários de IA por partida atingido. Usando template.');
        const templateCommentary = generateTemplateCommentary(matchData, eventData);
        await set(cacheKey, templateCommentary, AI_COMMENTARY_CACHE_TTL);
        return templateCommentary;
      }
    }

    // 4. Construir prompt seguro (impede alucinações e invenções)
    const prompt = `
Você é um narrador esportivo profissional de rádio e TV no Brasil.
Gere um comentário de exatamente 1 ou 2 frases sobre o seguinte lance real:

Partida: ${matchData.homeTeam} ${matchData.homeScore} x ${matchData.awayScore} ${matchData.awayTeam}
Minuto: ${matchData.minute}'
Lance: ${eventData.type}${eventData.detail ? ` (${eventData.detail})` : ''}
${eventData.player ? `Jogador envolvido: ${eventData.player}` : ''}
${eventData.team ? `Time: ${eventData.team}` : ''}
${eventData.xg ? `xG estimado da finalização: ${eventData.xg}` : ''}

REGRAS OBRIGATÓRIAS:
- Use única e exclusivamente as informações fornecidas acima.
- NUNCA invente nomes de jogadores, placares, minutos ou estatísticas não informadas.
- Mantenha tom vibrante e natural de narração brasileira.
- Máximo de 2 frases curtas.
- Responda apenas com o texto do comentário narração, sem aspas, títulos ou introduções.
`;

    // 5. Chamar API da Anthropic com timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        max_tokens: 80,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      logger.error({ status: response.status }, 'Erro na API da Anthropic ao gerar comentário');
      const templateFallback = generateTemplateCommentary(matchData, eventData);
      await set(cacheKey, templateFallback, AI_COMMENTARY_CACHE_TTL);
      return templateFallback;
    }

    const data = await response.json() as { content: Array<{ text: string }> };
    const commentary = data.content?.[0]?.text?.trim() || generateTemplateCommentary(matchData, eventData);

    // Salvar no cache por ID do evento
    await set(cacheKey, commentary, AI_COMMENTARY_CACHE_TTL);
    return commentary;
  } catch (error) {
    logger.error(error, 'Erro ao gerar comentário com IA, aplicando fallback por template');
    const templateFallback = generateTemplateCommentary(matchData, eventData);
    return templateFallback;
  }
}

// Gerar comentário baseado em template (fallback)
export function generateTemplateCommentary(
  matchData: {
    homeTeam: string;
    awayTeam: string;
    homeScore: number;
    awayScore: number;
    minute: number;
  },
  eventData: {
    type: string;
    detail?: string;
    player?: string;
    team?: string;
    xg?: number;
  }
): string {
  const playerName = eventData.player || 'Um atleta';
  const teamName = eventData.team || matchData.homeTeam;
  const minute = matchData.minute;

  switch (eventData.type.toLowerCase()) {
    case 'goal':
      if (eventData.detail?.toLowerCase().includes('penalty')) {
        return `Pênalti convertido! ${playerName} bate com frieza e balança as redes para o ${teamName} aos ${minute}'!`;
      }
      return `GOL DO ${teamName.toUpperCase()}! ${playerName} marca aos ${minute}' e agita a partida!`;

    case 'card':
      if (eventData.detail?.toLowerCase().includes('red')) {
        return `Cartão vermelho direto! ${playerName} é expulso aos ${minute}' e o ${teamName} fica com um a menos!`;
      }
      return `Cartão amarelo para ${playerName} (${teamName}) aos ${minute}' após falta tática.`;

    case 'substitution':
      return `Substituição no ${teamName}: ${playerName} é chamado e entra em campo aos ${minute}'.`;

    case 'var':
      if (eventData.detail?.toLowerCase().includes('goal cancelled')) {
        return `GOL ANULADO! Após checagem do VAR aos ${minute}', o árbitro invalida o lance.`;
      }
      return `Lance em revisão pelo VAR aos ${minute}'. Expectativa no estádio.`;

    default:
      if (eventData.xg && eventData.xg >= 0.3) {
        return `Chance claríssima de gol! ${playerName} do ${teamName} finaliza perigosamente aos ${minute}'.`;
      }
      return `${playerName} arrisca a finalização para o ${teamName} aos ${minute}'.`;
  }
}

// Gerar comentário de início de jogo
export function generateKickoffCommentary(homeTeam: string, awayTeam: string): string {
  return `Bola rolando! Começa o duelo entre ${homeTeam} e ${awayTeam}.`;
}

// Gerar comentário de intervalo
export function generateHalftimeCommentary(
  homeTeam: string,
  awayTeam: string,
  homeScore: number,
  awayScore: number
): string {
  if (homeScore === awayScore) {
    return `Fim de primeiro tempo! ${homeTeam} e ${awayTeam} vão empatando em ${homeScore} a ${awayScore}.`;
  }
  const leader = homeScore > awayScore ? homeTeam : awayTeam;
  return `Fim de primeiro tempo! O ${leader} vai vencendo por ${Math.max(homeScore, awayScore)} a ${Math.min(homeScore, awayScore)}.`;
}

// Gerar comentário de fim de jogo
export function generateFulltimeCommentary(
  homeTeam: string,
  awayTeam: string,
  homeScore: number,
  awayScore: number
): string {
  if (homeScore === awayScore) {
    return `Apito final! Tudo igual entre ${homeTeam} e ${awayTeam}: ${homeScore} a ${awayScore}.`;
  }
  const winner = homeScore > awayScore ? homeTeam : awayTeam;
  const loser = homeScore > awayScore ? awayTeam : homeTeam;
  return `Fim de jogo! Vitória do ${winner} por ${Math.max(homeScore, awayScore)} a ${Math.min(homeScore, awayScore)} sobre o ${loser}.`;
}
