-- Add event status options
INSERT INTO public.admin_lookups (type, value, active)
VALUES 
  ('event_status', 'planned', true),
  ('event_status', 'past', true),
  ('event_status', 'cancelled', true),
  ('event_status', 'delayed', true)
ON CONFLICT DO NOTHING;

-- Add event type options
INSERT INTO public.admin_lookups (type, value, active)
VALUES 
  ('event_type', 'burn', true),
  ('event_type', 'burner_cafe', true),
  ('event_type', 'workshop', true),
  ('event_type', 'els', true),
  ('event_type', 'meetup', true),
  ('event_type', 'other', true)
ON CONFLICT DO NOTHING;