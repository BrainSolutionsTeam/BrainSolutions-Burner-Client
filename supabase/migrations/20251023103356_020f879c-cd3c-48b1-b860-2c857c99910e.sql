-- Add participants field to events table
ALTER TABLE public.events
ADD COLUMN participants integer;