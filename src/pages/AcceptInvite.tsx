import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, CheckCircle, XCircle, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

const AcceptInvite = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [inviteData, setInviteData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);

  const token = searchParams.get("token");

  useEffect(() => {
    if (!token) {
      setError("Invalid invitation link");
      setIsLoading(false);
      return;
    }

    fetchInviteData();
  }, [token]);

  const fetchInviteData = async () => {
    try {
      const { data, error } = await supabase
        .from("project_invites")
        .select(`
          id,
          email,
          role,
          expires_at,
          project_id,
          invited_by,
          profiles!project_invites_invited_by_fkey (
            display_name
          ),
          projects (
            name
          )
        `)
        .eq("token", token)
        .single();

      if (error) throw error;

      if (!data) {
        setError("Invitation not found");
        return;
      }

      // Check if invite has expired
      if (new Date(data.expires_at) < new Date()) {
        setError("This invitation has expired");
        return;
      }

      setInviteData(data);
    } catch (err) {
      console.error("Error fetching invite:", err);
      setError("Failed to load invitation");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcceptInvite = async () => {
    if (!inviteData) return;

    setIsAccepting(true);
    try {
      // Check if user is already authenticated
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        // Redirect to auth with invite token
        navigate(`/auth?invite=${token}`);
        return;
      }

      // Check if user email matches invite email
      if (user.email !== inviteData.email) {
        setError("This invitation is for a different email address");
        return;
      }

      // Add user as collaborator
      const { error: collabError } = await supabase
        .from("project_collaborators")
        .insert({
          project_id: inviteData.project_id,
          user_id: user.id,
          role: inviteData.role,
          invited_by: inviteData.invited_by,
          accepted_at: new Date().toISOString(),
        });

      if (collabError) {
        if (collabError.code === "23505") {
          setError("You are already a collaborator on this project");
        } else {
          throw collabError;
        }
        return;
      }

      // Delete the invite
      await supabase
        .from("project_invites")
        .delete()
        .eq("id", inviteData.id);

      toast.success("Successfully joined the project!");
      navigate(`/project/${inviteData.project_id}`);
    } catch (err) {
      console.error("Error accepting invite:", err);
      toast.error("Failed to accept invitation");
    } finally {
      setIsAccepting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-zinc-400 mx-auto mb-4" />
          <p className="text-muted-foreground">Loading invitation...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <XCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <CardTitle>Invalid Invitation</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Link to="/">
              <Button variant="outline">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Go Home
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CheckCircle className="w-12 h-12 text-zinc-400 mx-auto mb-4" />
          <CardTitle>Project Invitation</CardTitle>
          <CardDescription>
            You've been invited to collaborate on <strong>{inviteData?.projects?.name}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground space-y-2">
            <p><strong>Invited by:</strong> {inviteData?.profiles?.display_name || "Someone"}</p>
            <p><strong>Role:</strong> {inviteData?.role}</p>
            <p><strong>Email:</strong> {inviteData?.email}</p>
          </div>

          <Button
            onClick={handleAcceptInvite}
            disabled={isAccepting}
            className="w-full"
          >
            {isAccepting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Accepting...
              </>
            ) : (
              "Accept Invitation"
            )}
          </Button>

          <div className="text-center">
            <Link to="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AcceptInvite;