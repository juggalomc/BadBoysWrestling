
import { supabase } from './supabaseClient';
import { Event, Match, Move, Roster, Segment, Championship, ChampionshipHistory, Tournament, AppSettings, TagTeam, Faction, FactionMemberRecord, Storyline, News, UserProfile, PPVAccess, NewsletterSubscriber } from '../types';
import { MOCK_EVENTS, MOCK_MATCHES, MOCK_MOVES, MOCK_ROSTER, MOCK_SEGMENTS } from './mockData';
import { AIService } from './aiService';

// Helper to sanitize corrupted strings and handle [object Object]
const cleanStr = (val: any): string | undefined => {
    if (val === null || val === undefined) return val;
    const str = String(val);
    if (str === '[object Object]') return '';
    if (str.includes('[object Object]')) {
        return str.replace(/\[object Object\]/g, '').trim();
    }
    return str;
};

// Helper to remove UI-only fields and sanitize inputs
const sanitizeForDB = (obj: any) => {
    const { _sort, _type, ...rest } = obj;
    if (rest.description !== undefined) rest.description = cleanStr(rest.description);
    if (rest.biography !== undefined) rest.biography = cleanStr(rest.biography);
    if (rest.career_story !== undefined) rest.career_story = cleanStr(rest.career_story);
    if (rest.narrative !== undefined) rest.narrative = cleanStr(rest.narrative);
    if (rest.finisher !== undefined) rest.finisher = cleanStr(rest.finisher);
    if (rest.content !== undefined) rest.content = cleanStr(rest.content);
    if (rest.duration !== undefined) rest.duration = cleanStr(rest.duration);
    if (rest.finish_detail !== undefined) rest.finish_detail = cleanStr(rest.finish_detail);
    if (rest.match_on_card === "") rest.match_on_card = null;
    if (rest.show_number === "") rest.show_number = null;
    if (rest.order_on_card === "") rest.order_on_card = null;
    if (rest.content !== undefined) rest.content = cleanStr(rest.content);
    const fkFields = [
        'start_event_id', 'end_event_id', 'championship_id', 
        'tournament_id', 'winner_id', 'current_holder_id', 
        'member_1_id', 'member_2_id', 'debut_show_id', 'end_show_id',
        'joined_show_id', 'left_show_id', 'faction_id', 'wrestler_id'
    ];
    fkFields.forEach(field => {
        if (rest[field] === "") {
            rest[field] = null;
        }
    });
    return rest;
};

// In-memory cache to reduce Supabase round-trips
const cache: {
    roster: Roster[] | null;
    settings: AppSettings | null;
    events: Event[] | null;
} = {
    roster: null,
    settings: null,
    events: null
};

export const DataService = {
  getSettings: async (): Promise<AppSettings> => {
      if (cache.settings) return cache.settings;
      const { data, error } = await supabase.from('settings').select('*').eq('id', 'global').single();
      if (error || !data) return { logo_url: '', imgbb_key: '' };
      const settings = { ...data };
      if (Array.isArray(settings.segment_types)) {
          settings.segment_types = settings.segment_types.join(', ');
      }
      cache.settings = settings as AppSettings;
      return settings as AppSettings;
  },

  saveSettings: async (settings: AppSettings): Promise<void> => {
      const dbSettings: any = { ...settings };
      if (typeof dbSettings.segment_types === 'string') {
          dbSettings.segment_types = dbSettings.segment_types.split(',').map((s: string) => s.trim()).filter(Boolean);
      }
      const { error } = await supabase.from('settings').upsert({ id: 'global', ...dbSettings });
      if (error) throw error;
      cache.settings = settings;
  },

  seedDatabase: async (): Promise<boolean> => {
    try {
      await supabase.from('roster').upsert(MOCK_ROSTER);
      await supabase.from('events').upsert(MOCK_EVENTS);
      await supabase.from('moves').upsert(MOCK_MOVES);
      await supabase.from('matches').upsert(MOCK_MATCHES);
      await supabase.from('segments').upsert(MOCK_SEGMENTS);
      await supabase.from('settings').upsert({ id: 'global' }).select();
      // Clear cache after seed
      cache.roster = null;
      cache.events = null;
      cache.settings = null;
      return true;
    } catch (error: any) {
      console.error('Error seeding database:', error.message || error);
      return false;
    }
  },

  getRoster: async (forceRefresh = false): Promise<Roster[]> => {
    if (cache.roster && !forceRefresh) return cache.roster;
    const { data, error } = await supabase.from('roster').select('*').order('name');
    if (error) return [];
    cache.roster = data as Roster[];
    return data as Roster[];
  },
  
  getRosterById: async (id: string): Promise<Roster | null> => {
    // Try to find in cache first
    if (cache.roster) {
        const found = cache.roster.find(r => r.id === id);
        if (found) return found;
    }
    const { data, error } = await supabase.from('roster').select('*').eq('id', id).single();
    if (error) return null;
    return data as Roster;
  },

  addRoster: async (wrestler: Roster) => {
    const cleanWrestler = sanitizeForDB(wrestler);
    const { data, error } = await supabase.from('roster').insert(cleanWrestler).select().single();
    if (error) throw error;
    cache.roster = null; // Invalidate cache
    return data as Roster;
  },

  updateRoster: async (wrestler: Roster) => {
    const cleanWrestler = sanitizeForDB(wrestler);
    const { data, error } = await supabase.from('roster').update(cleanWrestler).eq('id', cleanWrestler.id).select().single();
    if (error) throw error;
    cache.roster = null; // Invalidate cache
    return data as Roster;
  },

  deleteRoster: async (id: string): Promise<void> => {
    const { error } = await supabase.from('roster').delete().eq('id', id);
    if (error) throw error;
    cache.roster = null; // Invalidate cache
  },

  getTagTeams: async (): Promise<TagTeam[]> => {
    const { data, error } = await supabase.from('tag_teams').select('*').order('name');
    if (error) return [];
    return data as TagTeam[];
  },

  addTagTeam: async (team: TagTeam): Promise<TagTeam> => {
    const clean = sanitizeForDB(team);
    const { data, error } = await supabase.from('tag_teams').insert(clean).select().single();
    if (error) throw error;
    return data as TagTeam;
  },

  updateTagTeam: async (team: TagTeam): Promise<TagTeam> => {
    const clean = sanitizeForDB(team);
    const { data, error } = await supabase.from('tag_teams').update(clean).eq('id', clean.id).select().single();
    if (error) throw error;
    return data as TagTeam;
  },

  deleteTagTeam: async (id: string): Promise<void> => {
    const { error } = await supabase.from('tag_teams').delete().eq('id', id);
    if (error) throw error;
  },

  getFactions: async (): Promise<Faction[]> => {
    const { data, error } = await supabase.from('factions').select('*, members:faction_members(wrestler_id, joined_show_id, left_show_id)').order('name');
    if (error) return [];
    return (data || []) as Faction[];
  },

  addFaction: async (faction: Faction): Promise<Faction> => {
    const { members, ...rest } = faction;
    const clean = sanitizeForDB(rest);
    const { data, error } = await supabase.from('factions').insert(clean).select().single();
    if (error) throw error;
    if (members && members.length > 0) {
      const inserts = members.map(m => sanitizeForDB({ faction_id: data.id, wrestler_id: m.wrestler_id, joined_show_id: m.joined_show_id, left_show_id: m.left_show_id }));
      await supabase.from('faction_members').insert(inserts);
    }
    return { ...data, members: members || [] };
  },

  updateFaction: async (faction: Faction): Promise<Faction> => {
    const { members, ...rest } = faction;
    const clean = sanitizeForDB(rest);
    const { data, error } = await supabase.from('factions').update(clean).eq('id', clean.id).select().single();
    if (error) throw error;
    await supabase.from('faction_members').delete().eq('faction_id', faction.id);
    if (members && members.length > 0) {
      const inserts = members.map(m => sanitizeForDB({ faction_id: faction.id, wrestler_id: m.wrestler_id, joined_show_id: m.joined_show_id, left_show_id: m.left_show_id }));
      await supabase.from('faction_members').insert(inserts);
    }
    return { ...data, members: members || [] };
  },

  deleteFaction: async (id: string): Promise<void> => {
    await supabase.from('faction_members').delete().eq('faction_id', id);
    const { error } = await supabase.from('factions').delete().eq('id', id);
    if (error) throw error;
  },

  getStorylines: async (): Promise<Storyline[]> => {
    const { data, error } = await supabase.from('storylines').select('*').order('created_at', { ascending: false });
    if (error) return [];
    return data as Storyline[];
  },

  addStoryline: async (storyline: Storyline): Promise<Storyline> => {
    const clean = sanitizeForDB(storyline);
    const { data, error } = await supabase.from('storylines').insert(clean).select().single();
    if (error) throw error;
    return data as Storyline;
  },

  updateStoryline: async (storyline: Storyline): Promise<Storyline> => {
    const clean = sanitizeForDB(storyline);
    const { data, error } = await supabase.from('storylines').update(clean).eq('id', clean.id).select().single();
    if (error) throw error;
    return data as Storyline;
  },

  deleteStoryline: async (id: string): Promise<void> => {
    const { error } = await supabase.from('storylines').delete().eq('id', id);
    if (error) throw error;
  },

  getEvents: async (forceRefresh = false): Promise<Event[]> => {
    if (cache.events && !forceRefresh) return cache.events;
    const { data, error } = await supabase.from('events').select('*').order('show_number', { ascending: false });
    if (error) return [];
    cache.events = data as Event[];
    return data as Event[];
  },

  addEvent: async (event: Event): Promise<Event> => {
    const cleanEvent = sanitizeForDB(event);
    const { data, error } = await supabase.from('events').insert(cleanEvent).select().single();
    if (error) throw error;
    cache.events = null; // Invalidate cache
    return data as Event;
  },

  updateEvent: async (event: Event): Promise<Event> => {
    const cleanEvent = sanitizeForDB(event);
    const { data, error } = await supabase.from('events').update(cleanEvent).eq('id', cleanEvent.id).select().single();
    if (error) throw error;
    cache.events = null; // Invalidate cache
    return data as Event;
  },

  _updateEventParticipants: async (eventId: string, newParticipantIds: string[]) => {
    if (!newParticipantIds || newParticipantIds.length === 0) return;
    try {
        const { data: event, error } = await supabase.from('events').select('participant_ids').eq('id', eventId).single();
        if (error) return;
        const currentIds: string[] = event.participant_ids || [];
        const uniqueSet = new Set([...currentIds, ...newParticipantIds]);
        const updatedIds = Array.from(uniqueSet);
        if (updatedIds.length > currentIds.length) {
            await supabase.from('events').update({ participant_ids: updatedIds }).eq('id', eventId);
        }
    } catch (err) {}
  },

  _updateTournamentParticipants: async (tournamentId: string, newParticipantIds: string[]) => {
    if (!tournamentId || !newParticipantIds || newParticipantIds.length === 0) return;
    try {
        const { data: tourney, error } = await supabase.from('tournaments').select('participant_ids').eq('id', tournamentId).single();
        if (error || !tourney) return;
        const currentIds: string[] = tourney.participant_ids || [];
        const uniqueSet = new Set([...currentIds, ...newParticipantIds]);
        const updatedIds = Array.from(uniqueSet);
        if (updatedIds.length > currentIds.length) {
            await supabase.from('tournaments').update({ participant_ids: updatedIds }).eq('id', tournamentId);
        }
    } catch (err) {}
  },

  getAllMatches: async (): Promise<Match[]> => {
    const { data, error } = await supabase.from('matches').select('*');
    if (error) return [];
    return data as Match[];
  },

  getMatchesForEvent: async (eventId: string): Promise<Match[]> => {
    const { data, error } = await supabase.from('matches').select('*').eq('show_id', eventId).order('match_on_card', { ascending: true });
    if (error) return [];
    return data as Match[];
  },

  addMatch: async (match: Match): Promise<Match> => {
    const cleanMatch = sanitizeForDB(match);
    const { data, error } = await supabase.from('matches').insert(cleanMatch).select().single();
    if (error) throw error;
    const participants = [...(cleanMatch.side_1_ids || []), ...(cleanMatch.side_2_ids || []), ...(cleanMatch.side_3_ids || []), ...(cleanMatch.side_4_ids || [])];
    await DataService._updateEventParticipants(cleanMatch.show_id, participants);
    if (cleanMatch.tournament_id) {
       await DataService._updateTournamentParticipants(cleanMatch.tournament_id, participants);
       await DataService.syncTournamentEvents(cleanMatch.tournament_id);
    }
    if (cleanMatch.championship_id && cleanMatch.winner_ids && cleanMatch.winner_ids.length === 1) {
       await DataService._handleTitleChange(cleanMatch.championship_id, cleanMatch.winner_ids[0], cleanMatch.id, cleanMatch.show_id);
    }
    return data as Match;
  },

  updateMatch: async (match: Match): Promise<Match> => {
    const cleanMatch = sanitizeForDB(match);
    const { data, error } = await supabase.from('matches').update(cleanMatch).eq('id', cleanMatch.id).select().single();
    if (error) throw error;
    const participants = [...(cleanMatch.side_1_ids || []), ...(cleanMatch.side_2_ids || []), ...(cleanMatch.side_3_ids || []), ...(cleanMatch.side_4_ids || [])];
    await DataService._updateEventParticipants(cleanMatch.show_id, participants);
    if (cleanMatch.tournament_id) {
       await DataService._updateTournamentParticipants(cleanMatch.tournament_id, participants);
       await DataService.syncTournamentEvents(cleanMatch.tournament_id);
    }
    if (cleanMatch.championship_id && cleanMatch.winner_ids && cleanMatch.winner_ids.length === 1) {
       await DataService._handleTitleChange(cleanMatch.championship_id, cleanMatch.winner_ids[0], cleanMatch.id, cleanMatch.show_id);
    }
    return data as Match;
  },

  deleteMatch: async (id: string): Promise<void> => {
      const { data: match } = await supabase.from('matches').select('tournament_id').eq('id', id).single();
      const { error } = await supabase.from('matches').delete().eq('id', id);
      if (error) throw error;
      if (match?.tournament_id) {
          await DataService.syncTournamentEvents(match.tournament_id);
      }
  },
  
  getMatchById: async (id: string): Promise<Match | null> => {
     const { data, error } = await supabase.from('matches').select('*').eq('id', id).single();
     if (error) return null;
     return data as Match;
  },

  _handleTitleChange: async (championshipId: string, winnerId: string, matchId: string, eventId: string) => {
      const { data: champ } = await supabase.from('championships').select('*').eq('id', championshipId).single();
      if(!champ) return;
      const currentHolderId = champ.current_holder_id;
      if (winnerId !== currentHolderId) {
          const { data: event } = await supabase.from('events').select('date').eq('id', eventId).single();
          const date = event?.date || new Date().toISOString().split('T')[0];
          if (currentHolderId) {
             const { data: history } = await supabase.from('championship_history').select('*').eq('championship_id', championshipId).eq('wrestler_id', currentHolderId).is('end_date', null).single();
             if (history) {
                 await supabase.from('championship_history').update({ end_date: date, lost_match_id: matchId }).eq('id', history.id);
             }
          }
          await supabase.from('championship_history').insert({ id: crypto.randomUUID(), championship_id: championshipId, wrestler_id: winnerId, won_match_id: matchId, start_date: date, end_date: null });
          await supabase.from('championships').update({ current_holder_id: winnerId }).eq('id', championshipId);
      }
  },

  getMatchesForWrestler: async (wrestlerId: string): Promise<Match[]> => {
    const { data, error } = await supabase
      .from('matches')
      .select('*')
      .or(`side_1_ids.cs.{${wrestlerId}},side_2_ids.cs.{${wrestlerId}},side_3_ids.cs.{${wrestlerId}},side_4_ids.cs.{${wrestlerId}}`);

    if (error) {
        console.error("Match participation query error:", error);
        return [];
    }
    return data as Match[];
  },

  getSegmentsForEvent: async (eventId: string): Promise<Segment[]> => {
    const { data, error } = await supabase.from('segments').select('*').eq('show_id', eventId).order('order_on_card', { ascending: true });
    if (error) return [];
    return data as Segment[];
  },
  
  getSegmentsForWrestler: async (wrestlerId: string): Promise<Segment[]> => {
    const { data, error } = await supabase.from('segments').select('*').contains('participant_ids', [wrestlerId]);
    if (error) return [];
    return data as Segment[];
  },
  
  addSegment: async (segment: Segment): Promise<Segment> => {
    const cleanSegment = sanitizeForDB(segment);
    const { data, error } = await supabase.from('segments').insert(cleanSegment).select().single();
    if (error) throw error;
    if (cleanSegment.participant_ids && cleanSegment.participant_ids.length > 0) {
      await DataService._updateEventParticipants(cleanSegment.show_id, cleanSegment.participant_ids);
    }
    return data as Segment;
  },

  updateSegment: async (segment: Segment): Promise<Segment> => {
    const cleanSegment = sanitizeForDB(segment);
    const { data, error } = await supabase.from('segments').update(cleanSegment).eq('id', cleanSegment.id).select().single();
    if (error) throw error;
     if (cleanSegment.participant_ids && cleanSegment.participant_ids.length > 0) {
      await DataService._updateEventParticipants(cleanSegment.show_id, cleanSegment.participant_ids);
    }
    return data as Segment;
  },

  deleteSegment: async (id: string): Promise<void> => {
      const { error } = await supabase.from('segments').delete().eq('id', id);
      if (error) throw error;
  },
  
  getSegmentById: async (id: string): Promise<Segment | null> => {
     const { data, error } = await supabase.from('segments').select('*').eq('id', id).single();
     if (error) return null;
     return data as Segment;
  },

  getMoves: async (): Promise<Move[]> => {
    const { data, error } = await supabase.from('moves').select('*').order('name');
    if (error) return [];
    return data as Move[];
  },

  getMovesForWrestler: async (wrestlerId: string): Promise<Move[]> => {
    const { data, error } = await supabase.from('moves').select('*').contains('wrestler_ids', [wrestlerId]);
    if (error) return [];
    return data as Move[];
  },

  addMove: async (move: Move): Promise<Move> => {
    const cleanMove = sanitizeForDB(move);
    const { data, error } = await supabase.from('moves').insert(cleanMove).select().single();
    if (error) throw error;
    return data as Move;
  },

  updateMove: async (move: Move): Promise<Move> => {
    const cleanMove = sanitizeForDB(move);
    const { data, error } = await supabase.from('moves').update(cleanMove).eq('id', cleanMove.id).select().single();
    if (error) throw error;
    return data as Move;
  },

  deleteMove: async (id: string): Promise<void> => {
    const { error } = await supabase.from('moves').delete().eq('id', id);
    if (error) throw error;
  },

  assignMoveToWrestler: async (moveId: string, wrestlerId: string): Promise<void> => {
    const { data: move } = await supabase.from('moves').select('wrestler_ids').eq('id', moveId).single();
    if (!move) return;
    const currentIds = move.wrestler_ids || [];
    if (!currentIds.includes(wrestlerId)) {
        await supabase.from('moves').update({ wrestler_ids: [...currentIds, wrestlerId] }).eq('id', moveId);
    }
  },

  removeMoveFromWrestler: async (moveId: string, wrestlerId: string): Promise<void> => {
    const { data: move } = await supabase.from('moves').select('wrestler_ids').eq('id', moveId).single();
    if (!move) return;
    const currentIds = move.wrestler_ids || [];
    if (currentIds.includes(wrestlerId)) {
        await supabase.from('moves').update({ wrestler_ids: currentIds.filter((id: string) => id !== wrestlerId) }).eq('id', moveId);
    }
  },

  getChampionships: async (): Promise<Championship[]> => {
      const { data, error } = await supabase.from('championships').select('*').eq('active', true);
      if(error) return [];
      return data as Championship[];
  },

  addChampionship: async (champ: Championship): Promise<Championship> => {
      const cleanChamp = sanitizeForDB(champ);
      const { data, error } = await supabase.from('championships').insert(cleanChamp).select().single();
      if(error) throw error;
      return data as Championship;
  },
  
  getChampionshipHistory: async (championshipId: string): Promise<ChampionshipHistory[]> => {
     const { data, error } = await supabase.from('championship_history').select('*').eq('championship_id', championshipId).order('start_date', { ascending: false });
     if(error) return [];
     return data as ChampionshipHistory[];
  },

  getTournaments: async (): Promise<Tournament[]> => {
      const { data, error } = await supabase.from('tournaments').select('*').order('created_at', { ascending: false });
      if(error) return [];
      return data as Tournament[];
  },

  getTournamentMatches: async (tournamentId: string): Promise<Match[]> => {
      const { data, error } = await supabase.from('matches').select('*').eq('tournament_id', tournamentId);
      if(error) return [];
      return data as Match[];
  },

  addTournament: async (tourney: Tournament): Promise<Tournament> => {
      const cleanTourney = sanitizeForDB(tourney);
      const { data, error } = await supabase.from('tournaments').insert(cleanTourney).select().single();
      if(error) throw error;
      return data as Tournament;
  },

  updateTournament: async (tourney: Tournament): Promise<Tournament> => {
     const cleanTourney = sanitizeForDB(tourney);
     const { data, error } = await supabase.from('tournaments').update(cleanTourney).eq('id', cleanTourney.id).select().single();
     if(error) throw error;
     return data as Tournament;
  },

  syncTournamentEvents: async (tournamentId: string): Promise<void> => {
      try {
          const { data: matches } = await supabase.from('matches').select('show_id').eq('tournament_id', tournamentId);
          if (!matches || matches.length === 0) return;
          const eventIds = Array.from(new Set(matches.map(m => m.show_id).filter(id => !!id)));
          if (eventIds.length === 0) return;
          const { data: events } = await supabase.from('events').select('id, date, show_number').in('id', eventIds);
          if (!events || events.length === 0) return;
          const sortedEvents = events.sort((a, b) => {
              const dateA = a.date || '';
              const dateB = b.date || '';
              if (dateA !== dateB) return dateA.localeCompare(dateB);
              return (a.show_number || 0) - (b.show_number || 0);
          });
          const startEventId = sortedEvents[0].id;
          const endEventId = sortedEvents[sortedEvents.length - 1].id;
          const { data: tourney } = await supabase.from('tournaments').select('status').eq('id', tournamentId).single();
          if (!tourney) return;
          const updateData: Partial<Tournament> = { start_event_id: startEventId, start_date: sortedEvents[0].date };
          if (tourney.status === 'Complete') {
              updateData.end_event_id = endEventId;
              updateData.end_date = sortedEvents[sortedEvents.length - 1].date;
          } else {
              updateData.end_event_id = null as any; 
              updateData.end_date = null as any;
          }
          await supabase.from('tournaments').update(updateData).eq('id', tournamentId);
      } catch (e) {}
  },

  regenerateWrestlerStory: async (wrestlerId: string) => { 
      try {
          const wrestler = await DataService.getRosterById(wrestlerId);
          if (!wrestler) return;
          
          const [matches, segments, events] = await Promise.all([
              DataService.getMatchesForWrestler(wrestlerId),
              DataService.getSegmentsForWrestler(wrestlerId),
              DataService.getEvents()
          ]);
          
          const story = await AIService.generateCareerStory(wrestler, matches, segments, events);
          if (story) {
              await DataService.updateRoster({ ...wrestler, career_story: story });
          }
      } catch (err) {
          console.error(`Failed to regenerate story for ${wrestlerId}:`, err);
          throw err;
      }
  },

  getFilteredHistoryForStoryline: async (side1Ids: string[], side2Ids: string[], startEvId: string, endEvId?: string, side3Ids: string[] = [], side4Ids: string[] = []) => {
      try {
          const { data: events } = await supabase.from('events').select('id, show_number, date').order('show_number', { ascending: true });
          if (!events) return { matches: [], segments: [] };
          
          const startEv = events.find(e => e.id === startEvId);
          const endEv = endEvId ? events.find(e => e.id === endEvId) : null;
          
          const startNum = startEv?.show_number || 0;
          const endNum = endEv?.show_number || 999999;
          
          const validEventIds = events.filter(e => e.show_number >= startNum && e.show_number <= endNum).map(e => e.id);
          
          if (validEventIds.length === 0) return { matches: [], segments: [] };

          const [allMatches, allSegments] = await Promise.all([
              supabase.from('matches').select('*').in('show_id', validEventIds),
              supabase.from('segments').select('*').in('show_id', validEventIds)
          ]);

          const allSideIds = [...side1Ids, ...side2Ids, ...side3Ids, ...side4Ids];
          
          const filteredMatches = (allMatches.data || []).filter(m => {
              const participants = [...m.side_1_ids, ...m.side_2_ids, ...(m.side_3_ids || []), ...(m.side_4_ids || [])];
              // Match is relevant if at least one participant from ANY of the sides is present
              return allSideIds.some(id => participants.includes(id));
          });

          const filteredSegments = (allSegments.data || []).filter(s => {
              const participants = s.participant_ids || [];
              return allSideIds.some(id => participants.includes(id));
          });

          return { matches: filteredMatches, segments: filteredSegments };
      } catch (err) {
          console.error("Storyline history gather failed", err);
          return { matches: [], segments: [] };
      }
  },

  regenerateGroupStory: async (groupId: string, type: 'team' | 'faction') => { console.log(`[Queue] Group story update requested for ${type} ${groupId}`); },

  getNews: async (): Promise<News[]> => {
    const { data, error } = await supabase.from('news').select('*').order('publish_date', { ascending: false });
    if (error) return [];
    return data as News[];
  },

  addNews: async (news: News): Promise<News> => {
    const cleanNews = sanitizeForDB(news);
    const { data, error } = await supabase.from('news').insert(cleanNews).select().single();
    if (error) throw error;
    return data as News;
  },

  updateNews: async (news: News): Promise<News> => {
    const cleanNews = sanitizeForDB(news);
    const { data, error } = await supabase.from('news').update(cleanNews).eq('id', cleanNews.id).select().single();
    if (error) throw error;
    return data as News;
  },

  deleteNews: async (id: string): Promise<void> => {
    const { error } = await supabase.from('news').delete().eq('id', id);
    if (error) throw error;
  },

  // User & Subscription Management
  getUserProfile: async (userId: string): Promise<UserProfile | null> => {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (error) return null;
    return data as UserProfile;
  },

  updateUserProfile: async (profile: Partial<UserProfile>): Promise<void> => {
    const { error } = await supabase.from('profiles').update(profile).eq('id', profile.id);
    if (error) throw error;
  },

  getAllUsers: async (): Promise<UserProfile[]> => {
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (error) return [];
    return data as UserProfile[];
  },

  getPPVAccess: async (userId: string): Promise<PPVAccess[]> => {
    const { data, error } = await supabase.from('ppv_access').select('*').eq('user_id', userId);
    if (error) return [];
    return data as PPVAccess[];
  },

  checkPPVAccess: async (userId: string, eventId: string): Promise<boolean> => {
    const { data, error } = await supabase.from('ppv_access').select('id').eq('user_id', userId).eq('event_id', eventId).single();
    if (error || !data) return false;
    return true;
  },

  grantPPVAccess: async (userId: string, eventId: string): Promise<void> => {
    const { error } = await supabase.from('ppv_access').insert({
      id: crypto.randomUUID(),
      user_id: userId,
      event_id: eventId,
      purchased_at: new Date().toISOString()
    });
    if (error) throw error;
  },

  subscribeToNewsletter: async (email: string): Promise<void> => {
    const { error } = await supabase.from('newsletter_subscribers').upsert({
      email,
      is_active: true
    }, { onConflict: 'email' });
    if (error) throw error;
  },

  getNewsletterSubscribers: async (): Promise<NewsletterSubscriber[]> => {
    const { data, error } = await supabase.from('newsletter_subscribers').select('*').order('created_at', { ascending: false });
    if (error) return [];
    return data as NewsletterSubscriber[];
  }
};
