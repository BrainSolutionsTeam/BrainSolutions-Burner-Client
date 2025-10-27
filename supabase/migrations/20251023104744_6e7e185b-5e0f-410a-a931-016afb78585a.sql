-- Add newsletter field to people table
ALTER TABLE public.people 
ADD COLUMN newsletter_belgian_burners boolean DEFAULT false;