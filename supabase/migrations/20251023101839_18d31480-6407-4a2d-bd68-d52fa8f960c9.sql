-- Add participation_role and participation_status to lookup_type enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'participation_role' AND enumtypid = 'lookup_type'::regtype) THEN
    ALTER TYPE lookup_type ADD VALUE 'participation_role';
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'participation_status' AND enumtypid = 'lookup_type'::regtype) THEN
    ALTER TYPE lookup_type ADD VALUE 'participation_status';
  END IF;
END$$;