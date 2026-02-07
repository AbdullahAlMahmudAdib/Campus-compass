-- Add is_banned column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN is_banned boolean NOT NULL DEFAULT false;

-- Add banned_at timestamp
ALTER TABLE public.profiles 
ADD COLUMN banned_at timestamp with time zone;

-- Add banned_by to track who banned the user
ALTER TABLE public.profiles 
ADD COLUMN banned_by uuid REFERENCES auth.users(id);