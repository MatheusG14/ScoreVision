// ============================================
// ScoreVision - Worker de Sincronização
// ============================================
// Sincroniza dados da API externa em intervalos regulares

import pino from 'pino';
import * as footballApi from '../services/footballApi';
import {
  getMatchByApiId,
  createMatch,
  updateMatch,
  updateLiveMatch,
} from '../db/models/matches';
import {
  getMatchEvents,
  createBulkEvents,
} from '../db/models/events';
import {
  getTeamMatchStatistics,
  createMatchStatistics,
  updateMatchStatistics,
  upsertStanding,
  upsertTopScorer,
} from '../db/models/statistics';
import {
  createLineup,
  deleteLineup,
  createBulkLineupPlayers,
} from '../db/models/lineups';
import {
  getLeagueByApiId,
  createLeague,
  updateLeague,
} from '../db/models/leagues';
import {
  getTeamByApiId,
  createTeam,
  updateTeam,
} from '../db/models/teams';
import {
  getPlayerByApiId,
  createPlayer,
  updatePlayer,
} from '../db/models/players';
import {
  getCoachByApiId,
  createCoach,
  updateCoach,
} from '../db/models/coaches';

import { emitToMatch, SocketEventType } from '../socket';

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

// Intervalos de sincronização (em segundos)
const SYNC_LIVE_MATCHES_INTERVAL = parseInt(process.env.SYNC_LIVE_MATCHES_INTERVAL || '15');
const SYNC_UPCOMING_MATCHES_INTERVAL = parseInt(process.env.SYNC_UPCOMING_MATCHES_INTERVAL || '300');
const SYNC_STANDINGS_INTERVAL = parseInt(process.env.SYNC_STANDINGS_INTERVAL || '3600');

// Obter data formatada no fuso de São Paulo (YYYY-MM-DD)
function getSaoPauloDate(offsetDays: number = 0): string {
  const date = new Date(Date.now() + offsetDays * 86400000);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

// Mapeamento de status da API para status interno
function mapApiStatus(apiStatus: string): string {
  const statusMap: Record<string, string> = {
    'NS': 'NS',
    'PENDING': 'NS',
    '1H': 'LIVE',
    '2H': 'LIVE',
    'ET': 'LIVE',
    'P': 'LIVE',
    'LIVE': 'LIVE',
    'HT': 'HT',
    'FT': 'FT',
    'AET': 'FT',
    'PEN': 'FT',
    'AWD': 'AWD',
    'CANCELLED': 'CANCELLED',
    'CANC': 'CANCELLED',
    'SUSPENDED': 'CANCELLED',
    'SUSP': 'CANCELLED',
  };
  return statusMap[apiStatus] || 'NS';
}

// Sincronizar campeonatos
async function syncLeagues(): Promise<void> {
  try {
    logger.info('Sincronizando campeonatos...');

    const data = await footballApi.getLeagues();

    if (!data || !data.response) {
      logger.warn('Nenhum dado de campeonatos recebido');
      return;
    }

    for (const leagueData of data.response) {
      const existingLeague = await getLeagueByApiId(leagueData.league.id);

      if (existingLeague) {
        await updateLeague(existingLeague.id, {
          name: leagueData.league.name,
          country: leagueData.country.name,
          country_code: leagueData.country.code,
          flag_url: leagueData.country.flag,
          logo_url: leagueData.league.logo,
          type: leagueData.league.type,
          season: leagueData.seasons?.[0]?.year,
        });
      } else {
        await createLeague({
          api_id: leagueData.league.id,
          name: leagueData.league.name,
          country: leagueData.country.name,
          country_code: leagueData.country.code,
          flag_url: leagueData.country.flag,
          logo_url: leagueData.league.logo,
          type: leagueData.league.type,
          season: leagueData.seasons?.[0]?.year,
        });
      }
    }

    logger.info('Campeonatos sincronizados com sucesso');
  } catch (error) {
    logger.error(error, 'Erro ao sincronizar campeonatos');
  }
}

// Sincronizar times de um campeonato
async function syncTeams(leagueId: number, season: number): Promise<void> {
  try {
    logger.info({ leagueId, season }, 'Sincronizando times...');

    const data = await footballApi.getTeams(leagueId, season);

    if (!data || !data.response) {
      logger.warn('Nenhum dado de times recebido');
      return;
    }

    for (const teamData of data.response) {
      const existingTeam = await getTeamByApiId(teamData.team.id);

      if (existingTeam) {
        await updateTeam(existingTeam.id, {
          name: teamData.team.name,
          logo_url: teamData.team.logo,
          founded: teamData.team.founded,
          venue_name: teamData.venue?.name,
          venue_city: teamData.venue?.city,
          venue_capacity: teamData.venue?.capacity,
          venue_surface: teamData.venue?.surface,
        });
      } else {
        await createTeam({
          api_id: teamData.team.id,
          name: teamData.team.name,
          logo_url: teamData.team.logo,
          founded: teamData.team.founded,
          venue_name: teamData.venue?.name,
          venue_city: teamData.venue?.city,
          venue_capacity: teamData.venue?.capacity,
          venue_surface: teamData.venue?.surface,
        });
      }
    }

    logger.info('Times sincronizados com sucesso');
  } catch (error) {
    logger.error(error, 'Erro ao sincronizar times');
  }
}

// Sincronizar partidas por data
async function syncFixturesByDate(date: string): Promise<void> {
  try {
    logger.info({ date }, 'Sincronizando partidas por data...');

    const data = await footballApi.getFixturesByDate(date);

    if (!data || !data.response) {
      logger.warn('Nenhum dado de partidas recebido');
      return;
    }

    for (const fixtureData of data.response) {
      await syncFixture(fixtureData);
    }

    logger.info('Partidas sincronizadas com sucesso');
  } catch (error) {
    logger.error(error, 'Erro ao sincronizar partidas por data');
  }
}

// Sincronizar partida individual
async function syncFixture(fixtureData: any): Promise<void> {
  try {
    const existingMatch = await getMatchByApiId(fixtureData.fixture.id);

    // Sincronizar liga
    const league = await getLeagueByApiId(fixtureData.league.id);
    if (!league) {
      await syncLeagues();
    }

    // Sincronizar times
    const homeTeam = await getTeamByApiId(fixtureData.teams.home.id);
    if (!homeTeam) {
      await syncTeams(fixtureData.league.id, fixtureData.league.season);
    }

    const awayTeam = await getTeamByApiId(fixtureData.teams.away.id);
    if (!awayTeam) {
      await syncTeams(fixtureData.league.id, fixtureData.league.season);
    }

    const status = mapApiStatus(fixtureData.fixture.status.short);

    if (existingMatch) {
      // Atualizar partida existente
      const wasLive = existingMatch.status === 'LIVE' || existingMatch.status === 'HT';
      const isLive = status === 'LIVE' || status === 'HT';
      const isFinished = status === 'FT';

      const updatePayload: Record<string, any> = {
        home_score: fixtureData.goals.home ?? existingMatch.home_score,
        away_score: fixtureData.goals.away ?? existingMatch.away_score,
        home_half_time_score: fixtureData.score.halftime?.home ?? existingMatch.home_half_time_score,
        away_half_time_score: fixtureData.score.halftime?.away ?? existingMatch.away_half_time_score,
        status,
        minute: fixtureData.fixture.status.elapsed,
        elapsed_time: fixtureData.fixture.status.elapsed,
        start_date: fixtureData.fixture.date,
        stadium: fixtureData.fixture.venue?.name,
        referee: fixtureData.fixture.referee,
        attendance: fixtureData.fixture.attendance,
        round: fixtureData.league.round,
      };

      if (isFinished && !existingMatch.finished_date) {
        updatePayload.finished_date = new Date();
      }

      await updateMatch(existingMatch.id, updatePayload);

      // Se mudou de não-live para live, emitir evento
      if (!wasLive && isLive) {
        emitToMatch(existingMatch.id, SocketEventType.MATCH_STARTED, { match_id: existingMatch.id });
      }

      // Se mudou de live para finalizado, emitir evento
      if (wasLive && !isLive && isFinished) {
        emitToMatch(existingMatch.id, SocketEventType.MATCH_FINISHED, { match_id: existingMatch.id });
      }

      // Se ao vivo, atualizar via função especial
      if (isLive) {
        await updateLiveMatch(
          fixtureData.fixture.id,
          fixtureData.goals.home ?? 0,
          fixtureData.goals.away ?? 0,
          fixtureData.fixture.status.elapsed || 0,
          status
        );
      }
    } else {
      // Criar nova partida
      const leagueData = await getLeagueByApiId(fixtureData.league.id);
      const homeTeamData = await getTeamByApiId(fixtureData.teams.home.id);
      const awayTeamData = await getTeamByApiId(fixtureData.teams.away.id);

      if (leagueData && homeTeamData && awayTeamData) {
        await createMatch({
          api_id: fixtureData.fixture.id,
          league_id: leagueData.id,
          season_id: leagueData.current_season_id,
          home_team_id: homeTeamData.id,
          away_team_id: awayTeamData.id,
          home_score: fixtureData.goals.home ?? 0,
          away_score: fixtureData.goals.away ?? 0,
          status,
          scheduled_date: fixtureData.fixture.date,
          stadium: fixtureData.fixture.venue?.name,
          referee: fixtureData.fixture.referee,
        });
      }
    }

    // Sincronizar eventos (se disponível)
    if (fixtureData.events && fixtureData.events.length > 0) {
      await syncFixtureEvents(fixtureData.fixture.id, fixtureData.events);
    }

    // Sincronizar estatísticas (se disponível)
    if (fixtureData.statistics && fixtureData.statistics.length > 0) {
      await syncFixtureStatistics(fixtureData.fixture.id, fixtureData.statistics);
    }

    // Sincronizar escalações (se disponível)
    if (fixtureData.lineups && fixtureData.lineups.length > 0) {
      await syncFixtureLineups(fixtureData.fixture.id, fixtureData.lineups);
    }
  } catch (error) {
    logger.error(error, 'Erro ao sincronizar partida');
  }
}

// Sincronizar eventos de uma partida sem duplicação
async function syncFixtureEvents(fixtureId: number, eventsData: any[]): Promise<void> {
  try {
    const match = await getMatchByApiId(fixtureId);
    if (!match) return;

    // Obter eventos existentes para não duplicar nem reemitir
    const existingEvents = await getMatchEvents(match.id);
    const existingKeys = new Set(
      existingEvents.map((e) =>
        e.api_id
          ? `api:${e.api_id}`
          : `${e.elapsed}:${e.team_id}:${e.type}:${e.detail || ''}:${e.player_id || ''}`
      )
    );

    const eventsToCreate = [];

    for (const eventData of eventsData) {
      // Sincronizar jogador se necessário
      if (eventData.player?.id) {
        const player = await getPlayerByApiId(eventData.player.id);
        if (!player) {
          await syncPlayer(eventData.player);
        }
      }

      // Sincronizar assistente se necessário
      if (eventData.assist?.id) {
        const player = await getPlayerByApiId(eventData.assist.id);
        if (!player) {
          await syncPlayer(eventData.assist);
        }
      }

      const team = await getTeamByApiId(eventData.team.id);
      const player = eventData.player ? await getPlayerByApiId(eventData.player.id) : null;
      const assistPlayer = eventData.assist ? await getPlayerByApiId(eventData.assist.id) : null;

      const eventApiId = eventData.time?.elapsed
        ? parseInt(`${fixtureId}${eventData.time.elapsed}${team?.id || 0}`)
        : undefined;

      const eventKey = eventApiId
        ? `api:${eventApiId}`
        : `${eventData.time?.elapsed}:${team?.id}:${eventData.type}:${eventData.detail || ''}:${player?.id || ''}`;

      // Apenas adicionar se não existir previamente
      if (!existingKeys.has(eventKey)) {
        existingKeys.add(eventKey);
        eventsToCreate.push({
          match_id: match.id,
          api_id: eventApiId,
          elapsed: eventData.time?.elapsed,
          elapsed_plus: eventData.time?.extra,
          team_id: team?.id,
          player_id: player?.id,
          assist_player_id: assistPlayer?.id,
          type: eventData.type,
          detail: eventData.detail,
          comments: eventData.comments,
          is_home: team?.id === match.home_team_id,
        });
      }
    }

    if (eventsToCreate.length > 0) {
      const createdEvents = await createBulkEvents(eventsToCreate);

      // Emitir evento WebSocket apenas para os eventos novos
      for (const event of createdEvents) {
        emitToMatch(match.id, SocketEventType.MATCH_EVENT, event);
      }

      logger.info(
        { matchId: match.id, newCount: eventsToCreate.length },
        'Novos eventos sincronizados e emitidos'
      );
    }
  } catch (error) {
    logger.error(error, 'Erro ao sincronizar eventos da partida');
  }
}

// Sincronizar estatísticas de uma partida
async function syncFixtureStatistics(fixtureId: number, statsData: any[]): Promise<void> {
  try {
    const match = await getMatchByApiId(fixtureId);
    if (!match) return;

    for (const teamStats of statsData) {
      const team = await getTeamByApiId(teamStats.team.id);
      if (!team) continue;

      const existingStats = await getTeamMatchStatistics(match.id, team.id);

      const stats = teamStats.statistics;
      const statsObj: any = {};

      // Mapear estatísticas
      for (const stat of stats) {
        switch (stat.type) {
          case 'Ball Possession':
            statsObj.possession = parseInt(stat.value) || 0;
            break;
          case 'Total Shots':
            statsObj.shots_total = parseInt(stat.value) || 0;
            break;
          case 'Shots on Goal':
            statsObj.shots_on_goal = parseInt(stat.value) || 0;
            break;
          case 'Shots off Goal':
            statsObj.shots_off_goal = parseInt(stat.value) || 0;
            break;
          case 'Blocked Shots':
            statsObj.blocked_shots = parseInt(stat.value) || 0;
            break;
          case 'Shots inside box':
            statsObj.shots_inside_box = parseInt(stat.value) || 0;
            break;
          case 'Shots outside box':
            statsObj.shots_outside_box = parseInt(stat.value) || 0;
            break;
          case 'Total passes':
            statsObj.passes_total = parseInt(stat.value) || 0;
            break;
          case 'Passes accurate':
            statsObj.passes_accuracy = parseInt(stat.value) || 0;
            break;
          case 'Fouls':
            statsObj.fouls = parseInt(stat.value) || 0;
            break;
          case 'Corner Kicks':
            statsObj.corners = parseInt(stat.value) || 0;
            break;
          case 'Offsides':
            statsObj.offsides = parseInt(stat.value) || 0;
            break;
          case 'Yellow Cards':
            statsObj.yellow_cards = parseInt(stat.value) || 0;
            break;
          case 'Red Cards':
            statsObj.red_cards = parseInt(stat.value) || 0;
            break;
          case 'Saves':
            statsObj.saves = parseInt(stat.value) || 0;
            break;
          case 'Interceptions':
            statsObj.interceptions = parseInt(stat.value) || 0;
            break;
          case 'Hit Woodwork':
            statsObj.hit_woodwork = parseInt(stat.value) || 0;
            break;
          case 'Tackles':
            statsObj.tackles = parseInt(stat.value) || 0;
            break;
          case 'Dribbles':
            statsObj.dribbles_success = parseInt(stat.value?.split(' ')[0]) || 0;
            statsObj.dribbles_attempts = parseInt(stat.value?.split(' ')[1]) || 0;
            break;
          case 'Duels won':
            statsObj.duels_won = parseInt(stat.value?.split(' ')[0]) || 0;
            statsObj.duels_total = parseInt(stat.value?.split(' ')[1]) || 0;
            break;
          case 'Aerials won':
            statsObj.aerials_won = parseInt(stat.value?.split(' ')[0]) || 0;
            statsObj.aerials_total = parseInt(stat.value?.split(' ')[1]) || 0;
            break;
        }
      }

      // Verificar se houve mudança real antes de emitir
      let hasChanged = !existingStats;
      if (existingStats) {
        hasChanged = Object.keys(statsObj).some(
          (key) => (existingStats as any)[key] !== statsObj[key]
        );
      }

      if (existingStats) {
        await updateMatchStatistics(match.id, team.id, statsObj);
      } else {
        await createMatchStatistics({
          match_id: match.id,
          team_id: team.id,
          ...statsObj,
        });
      }

      // Emitir evento WebSocket somente quando há mudança real
      if (hasChanged) {
        emitToMatch(match.id, SocketEventType.STATS_UPDATE, {
          match_id: match.id,
          team_id: team.id,
          stats: statsObj,
        });
      }
    }
  } catch (error) {
    logger.error(error, 'Erro ao sincronizar estatísticas da partida');
  }
}

// Sincronizar escalações de uma partida
async function syncFixtureLineups(fixtureId: number, lineupsData: any[]): Promise<void> {
  try {
    const match = await getMatchByApiId(fixtureId);
    if (!match) return;

    for (const lineupData of lineupsData) {
      const team = await getTeamByApiId(lineupData.team.id);
      if (!team) continue;

      // Sincronizar técnico
      if (lineupData.coach) {
        const coach = await getCoachByApiId(lineupData.coach.id);
        if (!coach) {
          await syncCoach(lineupData.coach);
        }
      }

      // Deletar escalação antiga
      await deleteLineup(match.id, team.id);

      // Criar nova escalação
      const coachData = lineupData.coach ? await getCoachByApiId(lineupData.coach.id) : null;
      const lineup = await createLineup({
        match_id: match.id,
        team_id: team.id,
        formation: lineupData.formation,
        coach_id: coachData?.id,
      });

      // Sincronizar jogadores
      const playersToCreate = [];

      for (const playerData of lineupData.startXI || []) {
        const player = await getPlayerByApiId(playerData.player.id);
        if (!player) {
          await syncPlayer(playerData.player);
        }

        const playerObj = await getPlayerByApiId(playerData.player.id);

        playersToCreate.push({
          lineup_id: lineup.id,
          player_id: playerObj?.id,
          position: playerData.player.pos,
          shirt_number: playerData.player.number,
          is_starting: true,
          captain: playerData.player.captain || false,
        });
      }

      for (const playerData of lineupData.substitutes || []) {
        const player = await getPlayerByApiId(playerData.player.id);
        if (!player) {
          await syncPlayer(playerData.player);
        }

        const playerObj = await getPlayerByApiId(playerData.player.id);

        playersToCreate.push({
          lineup_id: lineup.id,
          player_id: playerObj?.id,
          position: playerData.player.pos,
          shirt_number: playerData.player.number,
          is_starting: false,
          captain: false,
        });
      }

      if (playersToCreate.length > 0) {
        await createBulkLineupPlayers(playersToCreate);
      }
    }
  } catch (error) {
    logger.error(error, 'Erro ao sincronizar escalações da partida');
  }
}

// Sincronizar jogador
async function syncPlayer(playerData: any): Promise<void> {
  try {
    const existingPlayer = await getPlayerByApiId(playerData.id);

    if (existingPlayer) {
      await updatePlayer(existingPlayer.id, {
        name: playerData.name,
        photo_url: playerData.photo,
        nationality: playerData.nationality,
        birth_date: playerData.birth?.date,
        age: playerData.birth?.age,
        height: playerData.height,
        weight: playerData.weight,
        position: playerData.position,
        shirt_number: playerData.number,
      });
    } else {
      await createPlayer({
        api_id: playerData.id,
        name: playerData.name,
        photo_url: playerData.photo,
        nationality: playerData.nationality,
        birth_date: playerData.birth?.date,
        age: playerData.birth?.age,
        height: playerData.height,
        weight: playerData.weight,
        position: playerData.position,
        shirt_number: playerData.number,
      });
    }
  } catch (error) {
    logger.error(error, 'Erro ao sincronizar jogador');
  }
}

// Sincronizar técnico
async function syncCoach(coachData: any): Promise<void> {
  try {
    const existingCoach = await getCoachByApiId(coachData.id);

    if (existingCoach) {
      await updateCoach(existingCoach.id, {
        name: coachData.name,
        photo_url: coachData.photo,
        nationality: coachData.nationality,
        birth_date: coachData.birth?.date,
        age: coachData.birth?.age,
      });
    } else {
      await createCoach({
        api_id: coachData.id,
        name: coachData.name,
        photo_url: coachData.photo,
        nationality: coachData.nationality,
        birth_date: coachData.birth?.date,
        age: coachData.birth?.age,
      });
    }
  } catch (error) {
    logger.error(error, 'Erro ao sincronizar técnico');
  }
}

// Sincronizar classificação
async function syncStandings(leagueId: number, season: number): Promise<void> {
  try {
    logger.info({ leagueId, season }, 'Sincronizando classificação...');

    const data = await footballApi.getStandings(leagueId, season);

    if (!data || !data.response) {
      logger.warn('Nenhum dado de classificação recebido');
      return;
    }

    for (const leagueData of data.response) {
      for (const standingData of leagueData.league.standings[0]) {
        const team = await getTeamByApiId(standingData.team.id);
        if (!team) continue;

        const form = standingData.form?.split('').join(' ') || '';

        await upsertStanding({
          league_id: leagueId,
          season_id: season,
          team_id: team.id,
          position: standingData.rank,
          played: standingData.all.played,
          won: standingData.all.win,
          draw: standingData.all.draw,
          lost: standingData.all.lose,
          goals_for: standingData.all.goals.for,
          goals_against: standingData.all.goals.against,
          points: standingData.points,
          form,
          home_played: standingData.home.played,
          home_won: standingData.home.win,
          home_draw: standingData.home.draw,
          home_lost: standingData.home.lose,
          home_goals_for: standingData.home.goals.for,
          home_goals_against: standingData.home.goals.against,
          away_played: standingData.away.played,
          away_won: standingData.away.win,
          away_draw: standingData.away.draw,
          away_lost: standingData.away.lose,
          away_goals_for: standingData.away.goals.for,
          away_goals_against: standingData.away.goals.against,
        });
      }
    }

    logger.info('Classificação sincronizada com sucesso');
  } catch (error) {
    logger.error(error, 'Erro ao sincronizar classificação');
  }
}

// Sincronizar artilheiros
async function syncTopScorers(leagueId: number, season: number): Promise<void> {
  try {
    logger.info({ leagueId, season }, 'Sincronizando artilheiros...');

    const data = await footballApi.getTopScorers(leagueId, season);

    if (!data || !data.response) {
      logger.warn('Nenhum dado de artilheiros recebido');
      return;
    }

    for (const scorerData of data.response) {
      const player = await getPlayerByApiId(scorerData.player.id);
      const team = await getTeamByApiId(scorerData.statistics[0].team.id);

      if (!player || !team) continue;

      await upsertTopScorer({
        league_id: leagueId,
        season_id: season,
        player_id: player.id,
        team_id: team.id,
        goals: scorerData.statistics[0].goals.total,
        assists: scorerData.statistics[0].goals.assists || 0,
        penalties: scorerData.statistics[0].penalty || 0,
        matches: scorerData.statistics[0].games.appearences,
        minutes: scorerData.statistics[0].games.minutes,
      });
    }

    logger.info('Artilheiros sincronizados com sucesso');
  } catch (error) {
    logger.error(error, 'Erro ao sincronizar artilheiros');
  }
}

// Loop principal de sincronização
async function mainLoop(): Promise<void> {
  logger.info('Iniciando worker de sincronização...');

  // Sincronizar campeonatos na inicialização
  await syncLeagues();

  // Intervalo para partidas ao vivo
  setInterval(async () => {
    try {
      const data = await footballApi.getLiveFixtures();

      if (data && data.response) {
        for (const fixtureData of data.response) {
          await syncFixture(fixtureData);
        }
      }

      logger.info('Partidas ao vivo sincronizadas');
    } catch (error) {
      logger.error(error, 'Erro ao sincronizar partidas ao vivo');
    }
  }, SYNC_LIVE_MATCHES_INTERVAL * 1000);

  // Intervalo para partidas agendadas (hoje e amanhã no fuso de São Paulo)
  setInterval(async () => {
    try {
      const today = getSaoPauloDate(0);
      const tomorrow = getSaoPauloDate(1);

      await syncFixturesByDate(today);
      await syncFixturesByDate(tomorrow);

      logger.info({ today, tomorrow }, 'Partidas agendadas sincronizadas');
    } catch (error) {
      logger.error(error, 'Erro ao sincronizar partidas agendadas');
    }
  }, SYNC_UPCOMING_MATCHES_INTERVAL * 1000);

  // Intervalo para classificação
  setInterval(async () => {
    try {
      // Sincronizar classificação das ligas principais
      const leagues = await footballApi.getLeagues();

      if (leagues && leagues.response) {
        for (const leagueData of leagues.response.slice(0, 10)) {
          const season = leagueData.seasons?.[0]?.year;
          if (season) {
            await syncStandings(leagueData.league.id, season);
            await syncTopScorers(leagueData.league.id, season);
          }
        }
      }

      logger.info('Classificação sincronizada');
    } catch (error) {
      logger.error(error, 'Erro ao sincronizar classificação');
    }
  }, SYNC_STANDINGS_INTERVAL * 1000);

  logger.info('Worker de sincronização rodando');
}

// Iniciar worker
mainLoop().catch((error) => {
  logger.error(error, 'Erro fatal no worker de sincronização');
  process.exit(1);
});
