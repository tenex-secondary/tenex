import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, UserPlus, X, Mail, Crown, Pencil, Eye, Users, Copy } from "lucide-react";

interface Collaborator {
  id: string;
  user_id: string;
  role: string;
  accepted_at: string | null;
  profile?: {
    display_name: string | null;
    avatar_url: string | null;
  };
}

interface PendingInvite {
  id: string;
  email: string;
  role: string;
  created_at: string;
}

interface ShareProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  projectName: string;
}

export function ShareProjectDialog({ open, onOpenChange, projectId, projectName }: ShareProjectDialogProps) {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("editor");
  const [isInviting, setIsInviting] = useState(false);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (open && projectId) {
      fetchCollaborators();
      fetchPendingInvites();
    }
  }, [open, projectId]);

  const fetchCollaborators = async () => {
    try {
      const { data, error } = await supabase
        .from("project_collaborators")
        .select(`
          id,
          user_id,
          role,
          accepted_at
        `)
        .eq("project_id", projectId);

      if (error) throw error;

      // Fetch profiles for each collaborator
      const collaboratorsWithProfiles = await Promise.all(
        (data || []).map(async (collab) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name, avatar_url")
            .eq("user_id", collab.user_id)
            .single();
          
          return {
            ...collab,
            profile: profile || undefined
          };
        })
      );

      setCollaborators(collaboratorsWithProfiles);
    } catch (error) {
      console.error("Error fetching collaborators:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPendingInvites = async () => {
    try {
      const { data, error } = await supabase
        .from("project_invites")
        .select("id, email, role, created_at")
        .eq("project_id", projectId);

      if (error) throw error;
      setPendingInvites(data || []);
    } catch (error) {
      console.error("Error fetching invites:", error);
    }
  };

  const handleInvite = async () => {
    if (!email.trim()) {
      toast.error("Please enter an email address");
      return;
    }

    if (!email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    setIsInviting(true);
    try {
      // Check if user already exists
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("user_id, display_name")
        .ilike("display_name", email)
        .maybeSingle();

      if (existingProfile) {
        // Add as collaborator directly
        const { error } = await supabase
          .from("project_collaborators")
          .insert({
            project_id: projectId,
            user_id: existingProfile.user_id,
            role,
            invited_by: user?.id,
            accepted_at: new Date().toISOString(), // Auto-accept for existing users
          });

        if (error) {
          if (error.code === "23505") {
            toast.error("This user is already a collaborator");
          } else {
            throw error;
          }
        } else {
          toast.success("Collaborator added!");
          fetchCollaborators();
        }
      } else {
        // Create invite
        const { data: invite, error } = await supabase
          .from("project_invites")
          .insert({
            project_id: projectId,
            email: email.toLowerCase(),
            role,
            invited_by: user?.id,
          })
          .select()
          .single();

        if (error) {
          if (error.code === "23505") {
            toast.error("An invite has already been sent to this email");
          } else {
            throw error;
          }
        } else {
          // Generate invite link for manual sharing
          const inviteUrl = `${window.location.origin}/accept-invite?token=${invite.token}`;

          // Copy invite link to clipboard
          try {
            await navigator.clipboard.writeText(inviteUrl);
            toast.success("Invitation created! Link copied to clipboard. You can share it manually.");
          } catch (clipboardError) {
            toast.success("Invitation created! Share this link: " + inviteUrl);
          }

          fetchPendingInvites();
        }
      }

      setEmail("");
    } catch (error) {
      console.error("Error inviting:", error);
      toast.error("Failed to send invitation");
    } finally {
      setIsInviting(false);
    }
  };

  const handleRemoveCollaborator = async (collaboratorId: string) => {
    try {
      const { error } = await supabase
        .from("project_collaborators")
        .delete()
        .eq("id", collaboratorId);

      if (error) throw error;
      toast.success("Collaborator removed");
      fetchCollaborators();
    } catch (error) {
      console.error("Error removing collaborator:", error);
      toast.error("Failed to remove collaborator");
    }
  };

  const handleCancelInvite = async (inviteId: string) => {
    try {
      const { error } = await supabase
        .from("project_invites")
        .delete()
        .eq("id", inviteId);

      if (error) throw error;
      toast.success("Invitation cancelled");
      fetchPendingInvites();
    } catch (error) {
      console.error("Error cancelling invite:", error);
      toast.error("Failed to cancel invitation");
    }
  };

  const handleCopyInviteLink = async (invite: PendingInvite) => {
    try {
      // Get the full invite data including token
      const { data, error } = await supabase
        .from("project_invites")
        .select("token")
        .eq("id", invite.id)
        .single();

      if (error) throw error;

      const inviteUrl = `${window.location.origin}/accept-invite?token=${data.token}`;
      await navigator.clipboard.writeText(inviteUrl);
      toast.success("Invite link copied to clipboard!");
    } catch (error) {
      console.error("Error copying invite link:", error);
      toast.error("Failed to copy invite link");
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "admin":
        return <Crown className="w-3 h-3" />;
      case "editor":
        return <Pencil className="w-3 h-3" />;
      default:
        return <Eye className="w-3 h-3" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Share "{projectName}"
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Invite Form */}
          <div className="flex gap-2">
            <div className="flex-1">
              <Input
                placeholder="Email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleInvite()}
              />
            </div>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="viewer">Viewer</SelectItem>
                <SelectItem value="editor">Editor</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleInvite} disabled={isInviting}>
              {isInviting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
            </Button>
          </div>

          {/* Current Collaborators */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">Team Members</h4>
            
            {isLoading ? (
              <div className="flex justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : collaborators.length === 0 && pendingInvites.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No collaborators yet. Invite someone to get started!
              </p>
            ) : (
              <div className="space-y-2">
                {collaborators.map((collab) => (
                  <div
                    key={collab.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-secondary/50"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={collab.profile?.avatar_url || undefined} />
                        <AvatarFallback className="text-xs">
                          {collab.profile?.display_name?.[0]?.toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">
                          {collab.profile?.display_name || "Unknown User"}
                        </p>
                        <Badge variant="secondary" className="text-xs gap-1">
                          {getRoleIcon(collab.role)}
                          {collab.role}
                        </Badge>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveCollaborator(collab.id)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}

                {/* Pending Invites */}
                {pendingInvites.map((invite) => (
                  <div
                    key={invite.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-secondary/50 border border-dashed border-border"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{invite.email}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs gap-1">
                            {getRoleIcon(invite.role)}
                            {invite.role}
                          </Badge>
                          <span className="text-xs text-muted-foreground">Pending</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopyInviteLink(invite)}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-white"
                        title="Copy invite link"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCancelInvite(invite.id)}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                        title="Cancel invitation"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Role Descriptions */}
          <div className="pt-4 border-t border-border">
            <h4 className="text-sm font-medium text-muted-foreground mb-2">Role Permissions</h4>
            <div className="grid gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <Eye className="w-3 h-3" />
                <span><strong>Viewer:</strong> Can view files and pages</span>
              </div>
              <div className="flex items-center gap-2">
                <Pencil className="w-3 h-3" />
                <span><strong>Editor:</strong> Can edit files and pages</span>
              </div>
              <div className="flex items-center gap-2">
                <Crown className="w-3 h-3" />
                <span><strong>Admin:</strong> Full access including sharing</span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
