-- Add participation_role and participation_status to lookup_type enum
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid WHERE t.typname = 'lookup_type' AND e.enumlabel = 'participation_role') THEN
    ALTER TYPE lookup_type ADD VALUE 'participation_role';
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid WHERE t.typname = 'lookup_type' AND e.enumlabel = 'participation_status') THEN
    ALTER TYPE lookup_type ADD VALUE 'participation_status';
  END IF;
END $$;