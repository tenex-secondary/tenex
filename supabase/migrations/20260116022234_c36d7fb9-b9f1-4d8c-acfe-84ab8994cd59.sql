-- Create project_collaborators table for team collaboration
CREATE TABLE public.project_collaborators (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('viewer', 'editor', 'admin')),
  invited_by UUID REFERENCES auth.users(id),
  invited_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  accepted_at TIMESTAMP WITH TIME ZONE,
  UNIQUE (project_id, user_id)
);

-- Enable RLS on project_collaborators
ALTER TABLE public.project_collaborators ENABLE ROW LEVEL SECURITY;

-- Create a security definer function to check if user is project collaborator
CREATE OR REPLACE FUNCTION public.is_project_collaborator(_project_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.project_collaborators
    WHERE project_id = _project_id
      AND user_id = _user_id
      AND accepted_at IS NOT NULL
  )
$$;

-- Create a function to check if user owns the project
CREATE OR REPLACE FUNCTION public.is_project_owner(_project_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.projects
    WHERE id = _project_id
      AND user_id = _user_id
  )
$$;

-- Create a function to check if user can access project (owner or collaborator)
CREATE OR REPLACE FUNCTION public.can_access_project(_project_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_project_owner(_project_id, _user_id) 
      OR public.is_project_collaborator(_project_id, _user_id)
$$;

-- Project collaborators policies
CREATE POLICY "Project owners can view collaborators"
ON public.project_collaborators FOR SELECT
USING (public.is_project_owner(project_id, auth.uid()) OR user_id = auth.uid());

CREATE POLICY "Project owners can add collaborators"
ON public.project_collaborators FOR INSERT
WITH CHECK (public.is_project_owner(project_id, auth.uid()));

CREATE POLICY "Project owners can update collaborators"
ON public.project_collaborators FOR UPDATE
USING (public.is_project_owner(project_id, auth.uid()));

CREATE POLICY "Project owners can remove collaborators"
ON public.project_collaborators FOR DELETE
USING (public.is_project_owner(project_id, auth.uid()) OR user_id = auth.uid());

-- Update projects policies to allow collaborators to view shared projects
DROP POLICY IF EXISTS "Users can view their own projects" ON public.projects;
CREATE POLICY "Users can view their own or shared projects"
ON public.projects FOR SELECT
USING (auth.uid() = user_id OR public.is_project_collaborator(id, auth.uid()));

-- Update pages policies to allow collaborators
DROP POLICY IF EXISTS "Users can view their own pages" ON public.pages;
CREATE POLICY "Users can view pages in accessible projects"
ON public.pages FOR SELECT
USING (public.can_access_project(project_id, auth.uid()));

DROP POLICY IF EXISTS "Users can update their own pages" ON public.pages;
CREATE POLICY "Users can update pages in accessible projects"
ON public.pages FOR UPDATE
USING (public.can_access_project(project_id, auth.uid()));

-- Create project_invites table for email invitations
CREATE TABLE public.project_invites (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('viewer', 'editor', 'admin')),
  invited_by UUID NOT NULL REFERENCES auth.users(id),
  token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '7 days'),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (project_id, email)
);

-- Enable RLS on project_invites
ALTER TABLE public.project_invites ENABLE ROW LEVEL SECURITY;

-- Project invites policies
CREATE POLICY "Project owners can view invites"
ON public.project_invites FOR SELECT
USING (public.is_project_owner(project_id, auth.uid()));

CREATE POLICY "Project owners can create invites"
ON public.project_invites FOR INSERT
WITH CHECK (public.is_project_owner(project_id, auth.uid()));

CREATE POLICY "Project owners can delete invites"
ON public.project_invites FOR DELETE
USING (public.is_project_owner(project_id, auth.uid()));