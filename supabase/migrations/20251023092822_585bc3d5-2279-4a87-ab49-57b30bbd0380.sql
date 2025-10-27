-- Add gender to the lookup_type enum (must be done first)
ALTER TYPE lookup_type ADD VALUE IF NOT EXISTS 'gender';