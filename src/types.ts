
export type TextModelType = 
  | 'gemini-3-flash-preview' 
  | 'gemini-3-pro-preview' 
  | 'gemini-flash-latest' 
  | 'gemini-flash-lite-latest'
  | 'gpt-4o'
  | 'grok-3'
  | 'claude-3-5-sonnet';

export interface Roster {
  id: string;
  name: string; // post_title
  nicknames?: string;
  image_link?: string;
  height?: string;
  weight?: string;
  from_location?: string;
  finisher?: string;
  signature_moves?: string;
  submission_moves?: string;
  moves?: string; // New generic moves field
  biography?: string; // post_content
  career_story?: string; // Auto-generated career narrative
  debut_show_id?: string;
  created_at?: string;
}

export interface TagTeam {
  id: string;
  name: string;
  member_1_id: string;
  member_2_id: string;
  description?: string;
  career_story?: string;
  image_link?: string;
  debut_show_id?: string;
  end_show_id?: string;
  created_at?: string;
}

export interface FactionMemberRecord {
  wrestler_id: string;
  joined_show_id?: string;
  left_show_id?: string;
}

export interface Faction {
  id: string;
  name: string;
  description?: string;
  career_story?: string;
  image_link?: string;
  debut_show_id?: string;
  end_show_id?: string;
  members: FactionMemberRecord[]; 
  created_at?: string;
}

export interface Storyline {
  id: string;
  title: string;
  side_1_ids: string[];
  side_2_ids: string[];
  side_3_ids?: string[];
  side_4_ids?: string[];
  start_event_id: string;
  end_event_id?: string;
  narrative?: string;
  status: 'Active' | 'Complete';
  created_at?: string;
}

export interface MatchType {
  id: string;
  name: string;
  sides: number;
  label: string;
}

export const MATCH_TYPES_CONFIG: Record<string, { sides: number; labelPrefix: string }> = {
  '1v1': { sides: 2, labelPrefix: 'Opponent' },
  '2v2': { sides: 2, labelPrefix: 'Team' },
  '3v3': { sides: 2, labelPrefix: 'Team' },
  'Triple Threat': { sides: 3, labelPrefix: 'Side' },
  'Fatal 4-Way': { sides: 4, labelPrefix: 'Side' },
  'Handicap': { sides: 2, labelPrefix: 'Side' },
  'Battle Royal': { sides: 1, labelPrefix: 'Entrants' },
  'Other': { sides: 4, labelPrefix: 'Side' }
};

export interface Move {
  id: string;
  name: string;
  type: 'Finisher' | 'Signature' | 'Submission' | 'Common' | 'Setup';
  description?: string;
  wrestler_ids: string[]; // IDs of wrestlers who use this move
}

export interface Championship {
  id: string;
  name: string;
  image_link?: string;
  current_holder_id?: string; // ID of Roster member
  active: boolean;
  created_at?: string;
}

export interface ChampionshipHistory {
  id: string;
  championship_id: string;
  wrestler_id: string;
  won_match_id?: string;
  lost_match_id?: string;
  start_date: string;
  end_date?: string;
  created_at?: string;
}

export type TournamentStatus = 'Upcoming' | 'Active' | 'Complete';

export interface Tournament {
  id: string;
  name: string;
  start_date?: string;
  end_date?: string;
  status: TournamentStatus;
  winner_id?: string;
  description?: string;
  participant_ids: string[];
  start_event_id?: string;
  end_event_id?: string;
  image_link?: string;
  created_at?: string;
}

export type MatchRole = 'Face' | 'Heel' | 'Neutral';
export type MatchLengthType = 'Squash' | 'Short' | 'Medium' | 'Long' | 'Epic';
export type SegmentLengthType = 'Short' | 'Medium' | 'Long';

export interface Match {
  id: string;
  title: string;
  show_id: string;
  match_type_id: string;
  match_on_card: number; // Order
  stipulations?: string;
  match_image?: string;
  description?: string; // post_content
  duration?: string; // e.g. "15:24"
  winner_ids: string[];
  loser_ids: string[];
  draw_ids: string[];
  
  // Participants organized by "sides" for rendering logic
  side_1_ids: string[];
  side_2_ids: string[];
  side_3_ids?: string[]; // For triple threats
  side_4_ids?: string[]; // For fatal 4 ways

  // Roles
  side_1_role?: MatchRole;
  side_2_role?: MatchRole;
  side_3_role?: MatchRole;
  side_4_role?: MatchRole;

  // New Fields
  match_length_type?: MatchLengthType;
  championship_id?: string;
  tournament_id?: string;
  tournament_round?: string; // e.g., "Quarter Final", "Final"
  finish_type?: string; // e.g. Pinfall, Submission, DQ
  finish_detail?: string; // e.g. "via Thunderbomb"
  created_at?: string;
}

export interface Segment {
  id: string;
  title: string;
  show_id: string;
  segment_type: string;
  description: string;
  segment_image?: string;
  participant_ids: string[];
  order_on_card: number;
  length_type?: SegmentLengthType;
  created_at?: string;
}

export interface Event {
  id: string;
  show_number: number;
  subtitle: string;
  title?: string; // Generated: BBW Show X [Subtitle]
  event_type?: 'Regular' | 'PPV';
  date?: string;
  image?: string;
  description?: string;
  participant_ids?: string[]; // List of unique roster IDs who appeared on the show
  commentary_team?: string; // e.g. "Bobby & Johnny Rich"
  audio_url?: string; // Link to generated show narration
  created_at?: string;
}

export interface AppSettings {
  logo_url?: string;
  imgbb_key?: string;
  google_client_id?: string;
  openai_api_key?: string;
  xai_api_key?: string;
  segment_types?: string;
  stripe_public_key?: string;
  stripe_secret_key?: string;
  paypal_client_id?: string;
  payment_provider?: 'stripe' | 'paypal';
}

export interface UserProfile {
  id: string;
  email: string;
  full_name?: string;
  is_admin: boolean;
  is_subscribed: boolean; // Newsletter
  subscription_status: 'none' | 'active' | 'expired';
  subscription_end_date?: string;
  created_at?: string;
}

export interface PPVAccess {
  id: string;
  user_id: string;
  event_id: string;
  purchased_at: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  is_active: boolean;
  created_at?: string;
}

export interface News {
  id: string;
  title: string;
  content: string;
  image_url?: string;
  publish_date: string;
  created_at?: string;
}

export type CardItem = 
  | { type: 'match'; data: Match }
  | { type: 'segment'; data: Segment };
