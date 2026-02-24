-- BBW Manager Supabase Schema

-- 1. SETTINGS
CREATE TABLE IF NOT EXISTS public.settings (
    id text PRIMARY KEY,
    logo_url text,
    imgbb_key text,
    openai_api_key text,
    xai_api_key text,
    segment_types text[] DEFAULT '{"Match", "Promo", "Backstage", "Contract Signing", "Highlight"}'
);

-- 2. ROSTER
CREATE TABLE IF NOT EXISTS public.roster (
    id text PRIMARY KEY,
    name text NOT NULL,
    nicknames text,
    height text,
    weight text,
    from_location text,
    biography text,
    career_story text,
    finisher text,
    image_url text,
    status text DEFAULT 'Active',
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 3. EVENTS
CREATE TABLE IF NOT EXISTS public.events (
    id text PRIMARY KEY,
    title text NOT NULL,
    subtitle text,
    date date,
    location text,
    description text,
    poster_url text,
    show_number integer,
    participant_ids text[] DEFAULT '{}',
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 4. MOVES
CREATE TABLE IF NOT EXISTS public.moves (
    id text PRIMARY KEY,
    name text NOT NULL,
    type text, -- 'Finisher', 'Signature', 'Common'
    description text,
    wrestler_ids text[] DEFAULT '{}',
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 5. MATCHES
CREATE TABLE IF NOT EXISTS public.matches (
    id text PRIMARY KEY,
    show_id text REFERENCES public.events(id) ON DELETE CASCADE,
    title text NOT NULL,
    match_type text,
    side_1_ids text[] DEFAULT '{}',
    side_2_ids text[] DEFAULT '{}',
    side_3_ids text[] DEFAULT '{}',
    side_4_ids text[] DEFAULT '{}',
    winner_ids text[] DEFAULT '{}',
    description text,
    duration text,
    match_on_card integer,
    championship_id text,
    tournament_id text,
    finish_detail text,
    star_rating numeric,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 6. SEGMENTS
CREATE TABLE IF NOT EXISTS public.segments (
    id text PRIMARY KEY,
    show_id text REFERENCES public.events(id) ON DELETE CASCADE,
    title text NOT NULL,
    segment_type text,
    participant_ids text[] DEFAULT '{}',
    description text,
    order_on_card integer,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 7. TAG TEAMS
CREATE TABLE IF NOT EXISTS public.tag_teams (
    id text PRIMARY KEY,
    name text NOT NULL,
    member_1_id text REFERENCES public.roster(id) ON DELETE SET NULL,
    member_2_id text REFERENCES public.roster(id) ON DELETE SET NULL,
    biography text,
    image_url text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 8. FACTIONS
CREATE TABLE IF NOT EXISTS public.factions (
    id text PRIMARY KEY,
    name text NOT NULL,
    biography text,
    image_url text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 9. FACTION MEMBERS
CREATE TABLE IF NOT EXISTS public.faction_members (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    faction_id text REFERENCES public.factions(id) ON DELETE CASCADE,
    wrestler_id text REFERENCES public.roster(id) ON DELETE CASCADE,
    joined_show_id text REFERENCES public.events(id) ON DELETE SET NULL,
    left_show_id text REFERENCES public.events(id) ON DELETE SET NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 10. CHAMPIONSHIPS
CREATE TABLE IF NOT EXISTS public.championships (
    id text PRIMARY KEY,
    name text NOT NULL,
    image_url text,
    current_holder_id text REFERENCES public.roster(id) ON DELETE SET NULL,
    active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 11. CHAMPIONSHIP HISTORY
CREATE TABLE IF NOT EXISTS public.championship_history (
    id text PRIMARY KEY,
    championship_id text REFERENCES public.championships(id) ON DELETE CASCADE,
    wrestler_id text REFERENCES public.roster(id) ON DELETE CASCADE,
    won_match_id text REFERENCES public.matches(id) ON DELETE SET NULL,
    lost_match_id text REFERENCES public.matches(id) ON DELETE SET NULL,
    start_date date,
    end_date date,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 12. TOURNAMENTS
CREATE TABLE IF NOT EXISTS public.tournaments (
    id text PRIMARY KEY,
    name text NOT NULL,
    description text,
    status text DEFAULT 'Active', -- 'Active', 'Complete'
    participant_ids text[] DEFAULT '{}',
    start_event_id text REFERENCES public.events(id) ON DELETE SET NULL,
    end_event_id text REFERENCES public.events(id) ON DELETE SET NULL,
    start_date date,
    end_date date,
    winner_id text REFERENCES public.roster(id) ON DELETE SET NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- 13. STORYLINES
CREATE TABLE IF NOT EXISTS public.storylines (
    id text PRIMARY KEY,
    title text NOT NULL,
    side_1_ids text[] DEFAULT '{}',
    side_2_ids text[] DEFAULT '{}',
    side_3_ids text[] DEFAULT '{}',
    side_4_ids text[] DEFAULT '{}',
    start_event_id text REFERENCES public.events(id) ON DELETE CASCADE,
    end_event_id text REFERENCES public.events(id) ON DELETE SET NULL,
    narrative text,
    status text DEFAULT 'Active',
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);

-- Enable RLS (Row Level Security) - Optional but recommended
-- For a simple manager app, you might want to allow all authenticated users to read/write
-- or just disable RLS for testing.

-- Example: Disable RLS for all tables (for initial setup ease)
ALTER TABLE public.settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.roster DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.events DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.moves DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.segments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.tag_teams DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.factions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.faction_members DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.championships DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.championship_history DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.storylines DISABLE ROW LEVEL SECURITY;
