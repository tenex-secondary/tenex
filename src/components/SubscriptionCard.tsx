import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, CreditCard, Calendar, ExternalLink } from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

const planDetails: Record<string, { name: string; color: string }> = {
  free: { name: "Free", color: "secondary" },
  pro: { name: "Pro", color: "default" },
  team: { name: "Team", color: "default" },
};

export const SubscriptionCard = () => {
  const { subscription, isLoading, isPro } = useSubscription();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const planType = subscription?.plan_type || "free";
  const plan = planDetails[planType] || planDetails.free;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Subscription
            </CardTitle>
            <CardDescription>
              Manage your subscription and billing
            </CardDescription>
          </div>
          <Badge variant={plan.color as "default" | "secondary"}>
            {plan.name}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {subscription?.current_period_end && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>
              {subscription.status === "active" ? "Renews" : "Expires"}{" "}
              {format(new Date(subscription.current_period_end), "MMM d, yyyy")}
            </span>
          </div>
        )}

        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => navigate("/pricing")}
          >
            {isPro ? "Change Plan" : "Upgrade"}
          </Button>
          
          {subscription?.razorpay_subscription_id && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                window.open(
                  `https://dashboard.razorpay.com/app/subscriptions`,
                  "_blank"
                )
              }
            >
              <ExternalLink className="h-4 w-4" />
            </Button>
          )}
        </div>

        {!isPro && (
          <p className="text-xs text-muted-foreground">
            Upgrade to Pro for unlimited projects and components.
          </p>
        )}
      </CardContent>
    </Card>
  );
};
