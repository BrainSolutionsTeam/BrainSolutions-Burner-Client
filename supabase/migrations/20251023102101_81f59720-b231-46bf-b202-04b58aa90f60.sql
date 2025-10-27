-- Insert participation role values into admin_lookups
INSERT INTO admin_lookups (type, value, active) VALUES
  ('participation_role', 'participant', true),
  ('participation_role', 'build', true),
  ('participation_role', 'strike', true),
  ('participation_role', 'lead', true),
  ('participation_role', 'co-lead', true)
ON CONFLICT DO NOTHING;

-- Insert participation status values into admin_lookups
INSERT INTO admin_lookups (type, value, active) VALUES
  ('participation_status', 'interested', true),
  ('participation_status', 'not_going', true),
  ('participation_status', 'confirmed', true),
  ('participation_status', 'attended', true),
  ('participation_status', 'cancelled', true)
ON CONFLICT DO NOTHING;

-- Change participations.role from enum to text array to support multiple roles
ALTER TABLE participations 
  ALTER COLUMN role DROP DEFAULT,
  ALTER COLUMN role TYPE text[] USING ARRAY[role::text],
  ALTER COLUMN role SET DEFAULT '{}';

-- Change participations.status from enum to text to use lookup values
ALTER TABLE participations
  ALTER COLUMN status DROP DEFAULT,
  ALTER COLUMN status TYPE text USING status::text,
  ALTER COLUMN status SET DEFAULT 'interested';