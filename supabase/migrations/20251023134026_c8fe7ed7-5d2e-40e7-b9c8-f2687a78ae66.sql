-- Add pronoun lookup type values
INSERT INTO public.admin_lookups (type, value, active) VALUES
  ('pronoun', 'she / her / hers', true),
  ('pronoun', 'he / him / his', true),
  ('pronoun', 'they / them / theirs', true),
  ('pronoun', 'other (see profile)', true);