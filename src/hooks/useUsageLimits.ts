import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface PlanLimits {
  maxProjects: number;
  maxComponents: number;
  maxStorageMb: number;
  planName: string;
}

export interface UsageData {
  projectsCount: number;
  componentsCount: number;
  storageUsedMb: number;
}

export interface UsageLimitsResult {
  limits: PlanLimits;
  usage: UsageData;
  isLoading: boolean;
  canCreateProject: boolean;
  canCreateComponent: boolean;
  canUseStorage: (additionalMb: number) => boolean;
  refreshUsage: () => Promise<void>;
  getUpgradeMessage: (resource: 'project' | 'component' | 'storage') => string;
}

// Plan limits configuration
const PLAN_LIMITS: Record<string, PlanLimits> = {
  free: {
    maxProjects: 3,
    maxComponents: 10,
    maxStorageMb: 50,
    planName: "Free",
  },
  pro: {
    maxProjects: 25,
    maxComponents: 100,
    maxStorageMb: 5000, // 5GB
    planName: "Pro",
  },
  team: {
    maxProjects: -1, // unlimited
    maxComponents: -1, // unlimited
    maxStorageMb: 50000, // 50GB
    planName: "Team",
  },
};

export const useUsageLimits = (): UsageLimitsResult => {
  const { user } = useAuth();
  const [planType, setPlanType] = useState<string>("free");
  const [usage, setUsage] = useState<UsageData>({
    projectsCount: 0,
    componentsCount: 0,
    storageUsedMb: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  const limits = PLAN_LIMITS[planType] || PLAN_LIMITS.free;

  const fetchSubscriptionAndUsage = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      // Fetch subscription plan type
      const { data: subscription } = await supabase
        .from("subscriptions")
        .select("plan_type, status")
        .eq("user_id", user.id)
        .maybeSingle();

      if (subscription && subscription.status === "active") {
        setPlanType(subscription.plan_type);
      } else {
        setPlanType("free");
      }

      // Fetch actual counts from projects and components tables
      const [projectsResult, componentsResult] = await Promise.all([
        supabase
          .from("projects")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id),
        supabase
          .from("components")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id),
      ]);

      // Get current month's usage record for storage
      const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
      const { data: usageData } = await supabase
        .from("usage")
        .select("storage_used_mb")
        .eq("user_id", user.id)
        .eq("month_year", currentMonth)
        .maybeSingle();

      setUsage({
        projectsCount: projectsResult.count || 0,
        componentsCount: componentsResult.count || 0,
        storageUsedMb: usageData?.storage_used_mb || 0,
      });
    } catch (error) {
      console.error("Error fetching usage limits:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSubscriptionAndUsage();
  }, [fetchSubscriptionAndUsage]);

  const canCreateProject = limits.maxProjects === -1 || usage.projectsCount < limits.maxProjects;
  const canCreateComponent = limits.maxComponents === -1 || usage.componentsCount < limits.maxComponents;

  const canUseStorage = (additionalMb: number): boolean => {
    if (limits.maxStorageMb === -1) return true;
    return usage.storageUsedMb + additionalMb <= limits.maxStorageMb;
  };

  const getUpgradeMessage = (resource: 'project' | 'component' | 'storage'): string => {
    const messages = {
      project: `You've reached the ${limits.maxProjects} project limit on the ${limits.planName} plan. Upgrade to create more projects.`,
      component: `You've reached the ${limits.maxComponents} component limit on the ${limits.planName} plan. Upgrade to create more components.`,
      storage: `You've reached the ${limits.maxStorageMb}MB storage limit on the ${limits.planName} plan. Upgrade for more storage.`,
    };
    return messages[resource];
  };

  return {
    limits,
    usage,
    isLoading,
    canCreateProject,
    canCreateComponent,
    canUseStorage,
    refreshUsage: fetchSubscriptionAndUsage,
    getUpgradeMessage,
  };
};
