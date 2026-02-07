import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useSubscription } from '@/hooks/useSubscription';

// Rate limits based on plan - optimized for $30/month budget for 100 paid users
export const AI_RATE_LIMITS = {
  free: {
    requestsPerDay: 10,
    tokensPerDay: 20_000,      // ~$0.01/day per free user with DeepSeek
    tokensPerRequest: 2_000,
    modelInfo: 'DeepSeek AI',
  },
  pro: {
    requestsPerDay: 50,
    tokensPerDay: 90_000,      // ~$0.30/user/month with Kimi ($30 for 100 users)
    tokensPerRequest: 4_000,
    modelInfo: 'Kimi AI (Premium)',
  },
  team: {
    requestsPerDay: 100,
    tokensPerDay: 150_000,
    tokensPerRequest: 8_000,
    modelInfo: 'Kimi AI (Premium)',
  },
};

export type PlanType = keyof typeof AI_RATE_LIMITS;

interface AIUsageData {
  requestsToday: number;
  tokensToday: number;
  lastReset: string;
}

// Database row type for ai_usage table
interface AIUsageRow {
  id: string;
  user_id: string;
  date: string;
  requests_today: number;
  tokens_today: number;
  provider: string | null;
  created_at: string;
  updated_at: string;
}

interface UseAIRateLimitsReturn {
  usage: AIUsageData | null;
  limits: typeof AI_RATE_LIMITS.free;
  planType: PlanType;
  isLoading: boolean;
  canMakeRequest: () => { allowed: boolean; reason?: string };
  trackUsage: (tokensUsed: number) => Promise<void>;
  remainingRequests: number;
  remainingTokens: number;
  usagePercentage: {
    requests: number;
    tokens: number;
  };
  refetch: () => Promise<void>;
}

export const useAIRateLimits = (): UseAIRateLimitsReturn => {
  const { user } = useAuth();
  const { isPro, isTeam, isActive } = useSubscription();
  const [usage, setUsage] = useState<AIUsageData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Determine plan type
  const planType: PlanType = isTeam && isActive ? 'team' : isPro && isActive ? 'pro' : 'free';
  const limits = AI_RATE_LIMITS[planType];

  const fetchUsage = useCallback(async () => {
    if (!user) {
      setUsage(null);
      setIsLoading(false);
      return;
    }

    const today = new Date().toISOString().split('T')[0];

    try {
      // Use type assertion since ai_usage table may not be in generated types yet
      const { data, error } = await (supabase as any)
        .from('ai_usage')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle() as { data: AIUsageRow | null; error: any };

      if (error) {
        console.error('Error fetching AI usage:', error);
        // If table doesn't exist yet, use default values
        setUsage({ requestsToday: 0, tokensToday: 0, lastReset: today });
      } else {
        setUsage(data ? {
          requestsToday: data.requests_today || 0,
          tokensToday: data.tokens_today || 0,
          lastReset: data.date,
        } : { requestsToday: 0, tokensToday: 0, lastReset: today });
      }
    } catch (err) {
      console.error('Error in fetchUsage:', err);
      setUsage({ requestsToday: 0, tokensToday: 0, lastReset: today });
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  const canMakeRequest = useCallback((): { allowed: boolean; reason?: string } => {
    if (!usage) return { allowed: true };

    if (usage.requestsToday >= limits.requestsPerDay) {
      return { 
        allowed: false, 
        reason: `Daily request limit reached (${limits.requestsPerDay} requests). Resets at midnight.${planType === 'free' ? ' Upgrade to Pro for more!' : ''}` 
      };
    }

    if (usage.tokensToday >= limits.tokensPerDay) {
      return { 
        allowed: false, 
        reason: `Daily token limit reached.${planType === 'free' ? ' Upgrade to Pro for 4.5x more tokens!' : ' Limit resets at midnight.'}` 
      };
    }

    return { allowed: true };
  }, [usage, limits, planType]);

  const trackUsage = useCallback(async (tokensUsed: number) => {
    if (!user) return;

    const today = new Date().toISOString().split('T')[0];
    const newRequestCount = (usage?.requestsToday || 0) + 1;
    const newTokenCount = (usage?.tokensToday || 0) + tokensUsed;

    try {
      // Use type assertion since ai_usage table may not be in generated types yet
      const { error } = await (supabase as any)
        .from('ai_usage')
        .upsert({
          user_id: user.id,
          date: today,
          requests_today: newRequestCount,
          tokens_today: newTokenCount,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,date',
        });

      if (error) {
        console.error('Error tracking AI usage:', error);
      }

      // Update local state immediately
      setUsage(prev => prev ? {
        ...prev,
        requestsToday: newRequestCount,
        tokensToday: newTokenCount,
      } : {
        requestsToday: newRequestCount,
        tokensToday: newTokenCount,
        lastReset: today,
      });
    } catch (err) {
      console.error('Error in trackUsage:', err);
    }
  }, [user, usage]);

  const remainingRequests = Math.max(0, limits.requestsPerDay - (usage?.requestsToday || 0));
  const remainingTokens = Math.max(0, limits.tokensPerDay - (usage?.tokensToday || 0));
  
  const usagePercentage = {
    requests: Math.min(100, ((usage?.requestsToday || 0) / limits.requestsPerDay) * 100),
    tokens: Math.min(100, ((usage?.tokensToday || 0) / limits.tokensPerDay) * 100),
  };

  return {
    usage,
    limits,
    planType,
    isLoading,
    canMakeRequest,
    trackUsage,
    remainingRequests,
    remainingTokens,
    usagePercentage,
    refetch: fetchUsage,
  };
};
