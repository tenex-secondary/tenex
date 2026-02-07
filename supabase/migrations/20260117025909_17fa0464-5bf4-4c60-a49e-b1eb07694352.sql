-- Add language/framework field to projects table
ALTER TABLE public.projects 
ADD COLUMN language text NOT NULL DEFAULT 'react';

-- Add comment for clarity
COMMENT ON COLUMN public.projects.language IS 'Programming language/framework: react, vue, html, javascript, typescript, python';