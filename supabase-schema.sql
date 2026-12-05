-- ==============================================================================
-- FLAME FOR YOU: SUPABASE DATABASE SETUP & SECURITY MIGRATION SCRIPT (IDEMPOTENT)
-- ==============================================================================
-- Run this script in Supabase Dashboard -> SQL Editor to:
-- 1. Create / migrate "profiles", "events", and "site_feedback" columns safely
-- 2. Enforce strict institutional (@flame.edu.in) Row Level Security (RLS)
-- ==============================================================================

-- 1. Create / update the PROFILES table
CREATE TABLE IF NOT EXISTS public.profiles (
  flame_email TEXT PRIMARY KEY,                       -- Strictly @flame.edu.in
  name TEXT NOT NULL,                                 -- Student display name
  academic_year TEXT NOT NULL DEFAULT 'UG2',          -- UG1, UG2, UG3, UG4, etc.
  category_preferences JSONB DEFAULT '[]'::jsonb,    -- Array of preferred category strings
  academic_timetable JSONB DEFAULT '[]'::jsonb,      -- Array of enrolled class objects for clash detection
  saved_events JSONB DEFAULT '[]'::jsonb,             -- Event IDs marked as Saved
  going_events JSONB DEFAULT '[]'::jsonb,             -- Event IDs marked as I'm Going
  favourite_events JSONB DEFAULT '[]'::jsonb,         -- Event IDs marked as Favourite (Star)
  favourite_categories JSONB DEFAULT '[]'::jsonb,     -- Starred categories
  posted_events JSONB DEFAULT '[]'::jsonb,            -- Event IDs posted by club/admin account
  posted_clubs JSONB DEFAULT '[]'::jsonb,             -- Organizers/clubs posted under by account
  quiz_completed BOOLEAN DEFAULT false,               -- Whether student completed initial 1-time onboarding
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS favourite_events JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS posted_events JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS posted_clubs JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS unavailability_note TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS unavailability_image TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS accessibility_prefs JSONB;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS quiz_completed BOOLEAN DEFAULT false;

-- 2. Create / update the EVENTS table
CREATE TABLE IF NOT EXISTS public.events (
  id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL,
  category TEXT NOT NULL,
  date DATE NOT NULL,
  "startDate" DATE,
  "endDate" DATE,
  start_date DATE,
  end_date DATE,
  time_start_end TEXT NOT NULL,
  time_start TEXT,
  time_end TEXT,
  venue_zone TEXT NOT NULL,
  room_specific TEXT,
  organizer TEXT NOT NULL,
  description TEXT NOT NULL,
  registration_deadline TEXT,
  registration_link TEXT,
  requirements_eligibility TEXT,
  event_image TEXT,
  status TEXT NOT NULL DEFAULT 'Upcoming',
  submitted_by TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.events ADD COLUMN IF NOT EXISTS "startDate" DATE;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS "endDate" DATE;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS item_type TEXT DEFAULT 'event';
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS has_interview BOOLEAN DEFAULT false;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS interview_details TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS ratings JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS feedback JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS saved_users JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS going_users JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS favourite_users JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS saved_count INT DEFAULT 0;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS going_count INT DEFAULT 0;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS favourite_count INT DEFAULT 0;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS poc_name TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS poc_number TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS photography_coverage TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS photobooth_collab BOOLEAN DEFAULT false;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS photobooth_collab_note TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS publish_at TIMESTAMP WITH TIME ZONE;

-- 3. Site Feedback Table
CREATE TABLE IF NOT EXISTS public.site_feedback (
  id TEXT PRIMARY KEY,
  user_email TEXT,
  category TEXT NOT NULL,
  rating INT,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Institutional Helper Function for RLS Policies
CREATE OR REPLACE FUNCTION public.is_verified_flame_user()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
AS $$
  SELECT
    auth.uid() IS NOT NULL
    AND (
      lower(coalesce(auth.jwt() ->> 'email', '')) LIKE '%@flame.edu.in'
      OR lower(coalesce(auth.jwt() ->> 'email', '')) IN ('tiyanashah21@gmail.com')
    );
$$;

-- 5. Enable Row Level Security (RLS) & Replace Permissive Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_feedback ENABLE ROW LEVEL SECURITY;

-- Profiles: Users may ONLY read, insert, or update their OWN verified institutional profile
DROP POLICY IF EXISTS "Public read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Public write profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;

CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  USING (
    public.is_verified_flame_user()
    AND lower(flame_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

CREATE POLICY "Users insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (
    public.is_verified_flame_user()
    AND lower(flame_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  USING (
    public.is_verified_flame_user()
    AND lower(flame_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
  WITH CHECK (
    public.is_verified_flame_user()
    AND lower(flame_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

-- Events: Restricted to authenticated FLAME users (never exposed to public anonymous internet)
DROP POLICY IF EXISTS "Public read events" ON public.events;
DROP POLICY IF EXISTS "Public insert events" ON public.events;
DROP POLICY IF EXISTS "Public update events" ON public.events;
DROP POLICY IF EXISTS "Public delete events" ON public.events;
DROP POLICY IF EXISTS "FLAME read events" ON public.events;
DROP POLICY IF EXISTS "FLAME insert events" ON public.events;
DROP POLICY IF EXISTS "FLAME update events" ON public.events;
DROP POLICY IF EXISTS "FLAME delete events" ON public.events;

CREATE POLICY "FLAME read events"
  ON public.events FOR SELECT
  USING (public.is_verified_flame_user());

CREATE POLICY "FLAME insert events"
  ON public.events FOR INSERT
  WITH CHECK (public.is_verified_flame_user());

CREATE POLICY "FLAME update events"
  ON public.events FOR UPDATE
  USING (public.is_verified_flame_user());

CREATE POLICY "FLAME delete events"
  ON public.events FOR DELETE
  USING (public.is_verified_flame_user());

-- Site Feedback: Verified FLAME users can submit; Admins can inspect
DROP POLICY IF EXISTS "Public read site_feedback" ON public.site_feedback;
DROP POLICY IF EXISTS "Public insert site_feedback" ON public.site_feedback;
DROP POLICY IF EXISTS "Admins read site_feedback" ON public.site_feedback;
DROP POLICY IF EXISTS "FLAME insert site_feedback" ON public.site_feedback;

CREATE POLICY "Admins read site_feedback"
  ON public.site_feedback FOR SELECT
  USING (
    lower(coalesce(auth.jwt() ->> 'email', '')) IN (
      'tiyana.shah@flame.edu.in',
      'tiyanashah21@gmail.com',
      'studentcouncil@flame.edu.in',
      'sportscommittee@flame.edu.in',
      'culturalcommittee@flame.edu.in'
    )
  );

CREATE POLICY "FLAME insert site_feedback"
  ON public.site_feedback FOR INSERT
  WITH CHECK (public.is_verified_flame_user());
