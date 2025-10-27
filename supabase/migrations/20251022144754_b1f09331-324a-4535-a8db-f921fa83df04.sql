-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create app_role enum for user roles
CREATE TYPE public.app_role AS ENUM ('super_admin', 'region_admin', 'user');

-- Create visibility_level enum
CREATE TYPE public.visibility_level AS ENUM ('private', 'members', 'public');

-- Create event_type enum
CREATE TYPE public.event_type AS ENUM ('burn', 'burner_cafe', 'workshop', 'els', 'meetup', 'other');

-- Create event_status enum
CREATE TYPE public.event_status AS ENUM ('planned', 'past', 'cancelled');

-- Create participation_role enum
CREATE TYPE public.participation_role AS ENUM ('participant', 'volunteer', 'team_lead', 'organizer', 'ranger', 'lnt', 'other');

-- Create participation_status enum
CREATE TYPE public.participation_status AS ENUM ('interested', 'confirmed', 'attended', 'declined');

-- Create lookup_type enum
CREATE TYPE public.lookup_type AS ENUM ('event_type', 'participation_role', 'community_role', 'skill', 'interest');

-- Create regions table
CREATE TABLE public.regions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  country_codes TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create people table
CREATE TABLE public.people (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT,
  last_name TEXT,
  display_name TEXT,
  burner_name TEXT,
  email TEXT UNIQUE,
  phone TEXT,
  nationality TEXT,
  country TEXT,
  city TEXT,
  address TEXT,
  lat NUMERIC,
  lng NUMERIC,
  roles_in_community TEXT[] DEFAULT '{}',
  skills TEXT[] DEFAULT '{}',
  interests TEXT[] DEFAULT '{}',
  camps TEXT[] DEFAULT '{}',
  languages TEXT[] DEFAULT '{}',
  instagram TEXT,
  facebook_url TEXT,
  discord TEXT,
  discord_name TEXT,
  website TEXT,
  picture_url TEXT,
  visibility_level public.visibility_level DEFAULT 'members',
  consent_email_contact BOOLEAN DEFAULT false,
  consent_map_visibility BOOLEAN DEFAULT false,
  preferred_language TEXT DEFAULT 'en',
  birthday DATE,
  gender TEXT,
  gender_pronouns TEXT,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  region_id UUID REFERENCES public.regions(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create events table
CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type public.event_type DEFAULT 'other',
  year INTEGER NOT NULL,
  start_date DATE,
  end_date DATE,
  country TEXT,
  city TEXT,
  address TEXT,
  lat NUMERIC,
  lng NUMERIC,
  website_url TEXT,
  official_burn BOOLEAN DEFAULT false,
  status public.event_status DEFAULT 'planned',
  region_id UUID REFERENCES public.regions(id) ON DELETE SET NULL,
  created_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create participations table
CREATE TABLE public.participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID REFERENCES public.people(id) ON DELETE CASCADE NOT NULL,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  role public.participation_role DEFAULT 'participant',
  year INTEGER NOT NULL,
  status public.participation_status DEFAULT 'interested',
  notes TEXT,
  created_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(person_id, event_id, year)
);

-- Create admin_lookups table
CREATE TABLE public.admin_lookups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type public.lookup_type NOT NULL,
  value TEXT NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(type, value)
);

-- Create audit_log table
CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role TEXT,
  action TEXT NOT NULL,
  target_table TEXT,
  target_id UUID,
  region_id UUID REFERENCES public.regions(id) ON DELETE SET NULL,
  diff_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create error_log table
CREATE TABLE public.error_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  context TEXT,
  message TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create user_roles table (secure role management)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  region_id UUID REFERENCES public.regions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role, region_id)
);

-- Create function to check user role (SECURITY DEFINER to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create function to get user regions (for region admins)
CREATE OR REPLACE FUNCTION public.get_user_regions(_user_id UUID)
RETURNS TABLE(region_id UUID)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT region_id
  FROM public.user_roles
  WHERE user_id = _user_id
    AND role = 'region_admin'
    AND region_id IS NOT NULL
$$;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_regions_updated_at
  BEFORE UPDATE ON public.regions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_people_updated_at
  BEFORE UPDATE ON public.people
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_participations_updated_at
  BEFORE UPDATE ON public.participations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_admin_lookups_updated_at
  BEFORE UPDATE ON public.admin_lookups
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_roles_updated_at
  BEFORE UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Enable RLS on all tables
ALTER TABLE public.regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.people ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_lookups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.error_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for regions
CREATE POLICY "Everyone can view regions"
  ON public.regions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only super admins can manage regions"
  ON public.regions FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- RLS Policies for people
CREATE POLICY "Users can view limited fields on all people"
  ON public.people FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update their own profile"
  ON public.people FOR UPDATE
  TO authenticated
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());

CREATE POLICY "Users can insert their own profile"
  ON public.people FOR INSERT
  TO authenticated
  WITH CHECK (owner_user_id = auth.uid());

CREATE POLICY "Region admins can manage people in their regions"
  ON public.people FOR ALL
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'region_admin') 
    AND region_id IN (SELECT get_user_regions(auth.uid()))
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'region_admin') 
    AND region_id IN (SELECT get_user_regions(auth.uid()))
  );

CREATE POLICY "Super admins can manage all people"
  ON public.people FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- RLS Policies for events
CREATE POLICY "Everyone can view events"
  ON public.events FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Region admins can manage events in their regions"
  ON public.events FOR ALL
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'region_admin') 
    AND region_id IN (SELECT get_user_regions(auth.uid()))
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'region_admin') 
    AND region_id IN (SELECT get_user_regions(auth.uid()))
  );

CREATE POLICY "Super admins can manage all events"
  ON public.events FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- RLS Policies for participations
CREATE POLICY "Users can view their own participations"
  ON public.participations FOR SELECT
  TO authenticated
  USING (
    person_id IN (SELECT id FROM public.people WHERE owner_user_id = auth.uid())
  );

CREATE POLICY "Users can manage their own participations"
  ON public.participations FOR ALL
  TO authenticated
  USING (
    person_id IN (SELECT id FROM public.people WHERE owner_user_id = auth.uid())
    OR created_by_user_id = auth.uid()
  )
  WITH CHECK (
    person_id IN (SELECT id FROM public.people WHERE owner_user_id = auth.uid())
  );

CREATE POLICY "Region admins can manage participations in their regions"
  ON public.participations FOR ALL
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'region_admin')
    AND event_id IN (
      SELECT id FROM public.events 
      WHERE region_id IN (SELECT get_user_regions(auth.uid()))
    )
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'region_admin')
    AND event_id IN (
      SELECT id FROM public.events 
      WHERE region_id IN (SELECT get_user_regions(auth.uid()))
    )
  );

CREATE POLICY "Super admins can manage all participations"
  ON public.participations FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- RLS Policies for admin_lookups
CREATE POLICY "Everyone can view admin lookups"
  ON public.admin_lookups FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admins can manage lookups"
  ON public.admin_lookups FOR ALL
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'super_admin') 
    OR public.has_role(auth.uid(), 'region_admin')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'super_admin') 
    OR public.has_role(auth.uid(), 'region_admin')
  );

-- RLS Policies for audit_log (write-only for system, read for admins)
CREATE POLICY "Admins can view audit logs"
  ON public.audit_log FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'super_admin') 
    OR public.has_role(auth.uid(), 'region_admin')
  );

CREATE POLICY "System can write audit logs"
  ON public.audit_log FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- RLS Policies for error_log (write-only for system, read for admins)
CREATE POLICY "Admins can view error logs"
  ON public.error_log FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'super_admin') 
    OR public.has_role(auth.uid(), 'region_admin')
  );

CREATE POLICY "System can write error logs"
  ON public.error_log FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- RLS Policies for user_roles (secure role management)
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Super admins can manage all roles"
  ON public.user_roles FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- Insert seed data for regions
INSERT INTO public.regions (name, country_codes) VALUES
  ('North America', ARRAY['US', 'CA', 'MX']),
  ('Europe', ARRAY['GB', 'FR', 'DE', 'ES', 'IT', 'NL', 'BE', 'CH', 'AT']),
  ('Asia Pacific', ARRAY['AU', 'NZ', 'JP', 'SG', 'TH']),
  ('South America', ARRAY['BR', 'AR', 'CL', 'CO']);

-- Insert seed data for admin_lookups
INSERT INTO public.admin_lookups (type, value) VALUES
  ('skill', 'Carpentry'),
  ('skill', 'Electrical'),
  ('skill', 'Plumbing'),
  ('skill', 'Art & Decoration'),
  ('skill', 'Sound Engineering'),
  ('interest', 'Music'),
  ('interest', 'Art'),
  ('interest', 'Workshops'),
  ('interest', 'Community Building'),
  ('community_role', 'Artist'),
  ('community_role', 'Builder'),
  ('community_role', 'DJ'),
  ('community_role', 'Facilitator'),
  ('community_role', 'Photographer');