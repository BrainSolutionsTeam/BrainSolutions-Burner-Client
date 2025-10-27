-- Add event_status and event_type to the lookup_type enum
ALTER TYPE lookup_type ADD VALUE IF NOT EXISTS 'event_status';
ALTER TYPE lookup_type ADD VALUE IF NOT EXISTS 'event_type';