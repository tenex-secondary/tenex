import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

interface UserData {
  user_id: string;
  email: string;
  display_name: string | null;
  created_at: string;
  is_flagged: boolean;
  project_count: number;
}

interface ProjectData {
  id: string;
  name: string;
  owner_email: string;
  owner_name: string | null;
  component_count: number;
  updated_at: string;
  is_disabled: boolean;
}

const Admin = () => {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [users, setUsers] = useState<UserData[]>([]);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [loading, setLoading] = useState(true);

  // Check admin status
  useEffect(() => {
    const checkAdminStatus = async () => {
      if (!user) return;
      
      const { data, error } = await supabase.rpc('has_role', {
        _user_id: user.id,
        _role: 'admin'
      });
      
      if (error) {
        console.error('Error checking admin status:', error);
        setIsAdmin(false);
        return;
      }
      
      setIsAdmin(data);
    };

    if (user) {
      checkAdminStatus();
    }
  }, [user]);

  // Redirect non-admins
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    } else if (isAdmin === false) {
      navigate('/dashboard');
    }
  }, [authLoading, user, isAdmin, navigate]);

  // Fetch admin data
  useEffect(() => {
    const fetchAdminData = async () => {
      if (!isAdmin) return;

      try {
        // Fetch all profiles with project counts
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, display_name, created_at, is_flagged');

        if (profilesError) throw profilesError;

        // Get project counts for each user
        const { data: projectCounts, error: projectCountsError } = await supabase
          .from('projects')
          .select('user_id');

        if (projectCountsError) throw projectCountsError;

        // Count projects per user
        const projectCountMap: Record<string, number> = {};
        projectCounts?.forEach(p => {
          projectCountMap[p.user_id] = (projectCountMap[p.user_id] || 0) + 1;
        });

        // Map profiles to user data (email would need auth.users access, using user_id for now)
        const usersData: UserData[] = (profilesData || []).map(profile => ({
          user_id: profile.user_id,
          email: `${profile.user_id.slice(0, 8)}...`, // Truncated ID as placeholder
          display_name: profile.display_name,
          created_at: profile.created_at,
          is_flagged: profile.is_flagged,
          project_count: projectCountMap[profile.user_id] || 0,
        }));

        setUsers(usersData);

        // Fetch all projects with component counts
        const { data: projectsData, error: projectsError } = await supabase
          .from('projects')
          .select('id, name, user_id, updated_at, is_disabled');

        if (projectsError) throw projectsError;

        // Get component counts
        const { data: componentCounts, error: componentCountsError } = await supabase
          .from('components')
          .select('user_id');

        if (componentCountsError) throw componentCountsError;

        // Create a map of user_id to profile data
        const profileMap: Record<string, { display_name: string | null }> = {};
        profilesData?.forEach(p => {
          profileMap[p.user_id] = { display_name: p.display_name };
        });

        // Count components per user (as proxy for project)
        const componentCountMap: Record<string, number> = {};
        componentCounts?.forEach(c => {
          componentCountMap[c.user_id] = (componentCountMap[c.user_id] || 0) + 1;
        });

        const projectsDataMapped: ProjectData[] = (projectsData || []).map(project => ({
          id: project.id,
          name: project.name,
          owner_email: `${project.user_id.slice(0, 8)}...`,
          owner_name: profileMap[project.user_id]?.display_name || null,
          component_count: componentCountMap[project.user_id] || 0,
          updated_at: project.updated_at,
          is_disabled: project.is_disabled,
        }));

        setProjects(projectsDataMapped);
      } catch (error) {
        console.error('Error fetching admin data:', error);
        toast({
          title: "Error",
          description: "Failed to load admin data",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    if (isAdmin) {
      fetchAdminData();
    }
  }, [isAdmin, toast]);

  const handleFlagUser = async (userId: string, flagged: boolean) => {
    const { error } = await supabase
      .from('profiles')
      .update({ is_flagged: flagged })
      .eq('user_id', userId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update user flag",
        variant: "destructive",
      });
      return;
    }

    setUsers(prev => prev.map(u => 
      u.user_id === userId ? { ...u, is_flagged: flagged } : u
    ));

    toast({
      title: flagged ? "User flagged" : "User unflagged",
      description: `User has been ${flagged ? 'flagged' : 'unflagged'} successfully.`,
    });
  };

  const handleDisableProject = async (projectId: string, disabled: boolean) => {
    const { error } = await supabase
      .from('projects')
      .update({ is_disabled: disabled })
      .eq('id', projectId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update project status",
        variant: "destructive",
      });
      return;
    }

    setProjects(prev => prev.map(p => 
      p.id === projectId ? { ...p, is_disabled: disabled } : p
    ));

    toast({
      title: disabled ? "Project disabled" : "Project enabled",
      description: `Project has been ${disabled ? 'disabled' : 'enabled'} successfully.`,
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (authLoading || isAdmin === null) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Verifying access...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <main className="flex-1 p-8">
          <div className="max-w-6xl mx-auto space-y-10">
            {/* Header */}
            <div className="border-b border-border pb-6">
              <h1 className="text-2xl font-semibold text-foreground">Admin</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Internal dashboard for TENEX operators
              </p>
            </div>

            {/* Users Section */}
            <section className="space-y-4">
              <h2 className="text-lg font-medium text-foreground">Users</h2>
              <div className="border border-border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>User</TableHead>
                      <TableHead>Date Joined</TableHead>
                      <TableHead className="text-center">Projects</TableHead>
                      <TableHead className="text-center">Flagged</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                          Loading...
                        </TableCell>
                      </TableRow>
                    ) : users.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                          No users found
                        </TableCell>
                      </TableRow>
                    ) : (
                      users.map((userData) => (
                        <TableRow key={userData.user_id}>
                          <TableCell>
                            <div>
                              <p className="font-medium text-foreground">
                                {userData.display_name || 'No name'}
                              </p>
                              <p className="text-xs text-muted-foreground font-mono">
                                {userData.user_id}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {formatDate(userData.created_at)}
                          </TableCell>
                          <TableCell className="text-center">
                            {userData.project_count}
                          </TableCell>
                          <TableCell className="text-center">
                            <Switch
                              checked={userData.is_flagged}
                              onCheckedChange={(checked) => handleFlagUser(userData.user_id, checked)}
                            />
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>

            {/* Projects Section */}
            <section className="space-y-4">
              <h2 className="text-lg font-medium text-foreground">Projects</h2>
              <div className="border border-border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Project Name</TableHead>
                      <TableHead>Owner</TableHead>
                      <TableHead className="text-center">Components</TableHead>
                      <TableHead>Last Updated</TableHead>
                      <TableHead className="text-center">Disabled</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          Loading...
                        </TableCell>
                      </TableRow>
                    ) : projects.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          No projects found
                        </TableCell>
                      </TableRow>
                    ) : (
                      projects.map((project) => (
                        <TableRow key={project.id}>
                          <TableCell className="font-medium text-foreground">
                            {project.name}
                          </TableCell>
                          <TableCell>
                            <p className="text-muted-foreground">
                              {project.owner_name || 'No name'}
                            </p>
                          </TableCell>
                          <TableCell className="text-center">
                            {project.component_count}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {formatDate(project.updated_at)}
                          </TableCell>
                          <TableCell className="text-center">
                            <Switch
                              checked={project.is_disabled}
                              onCheckedChange={(checked) => handleDisableProject(project.id, checked)}
                            />
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default Admin;
