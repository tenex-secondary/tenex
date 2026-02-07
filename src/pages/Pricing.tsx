import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Check, Loader2, Sparkles } from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import { useRazorpay } from "@/hooks/useRazorpay";
import { useToast } from "@/hooks/use-toast";

const plans = [
  {
    id: "free",
    name: "Free",
    price: 0,
    description: "Perfect for getting started",
    features: [
      "Up to 3 projects",
      "Up to 10 components",
      "50 MB storage",
      "Community support",
    ],
    limits: {
      projects: 3,
      components: 10,
      storage: 50,
    },
  },
  {
    id: "pro",
    name: "Pro",
    price: 12,
    description: "For serious builders",
    popular: true,
    features: [
      "Unlimited projects",
      "Unlimited components",
      "5 GB storage",
      "Priority support",
      "Advanced analytics",
      "Custom domains",
    ],
    limits: {
      projects: -1,
      components: -1,
      storage: 5120,
    },
  },
  {
    id: "team",
    name: "Team",
    price: 29,
    description: "For teams and agencies",
    features: [
      "Everything in Pro",
      "Team collaboration",
      "25 GB storage",
      "Dedicated support",
      "SSO integration",
      "API access",
    ],
    limits: {
      projects: -1,
      components: -1,
      storage: 25600,
    },
  },
];

const Pricing = () => {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { subscription, isLoading: subLoading } = useSubscription();
  const { createSubscription, isLoading: razorpayLoading, error: razorpayError } = useRazorpay();
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);

  // Show error toast if Razorpay fails
  useEffect(() => {
    if (razorpayError) {
      toast({
        title: "Payment Error",
        description: razorpayError,
        variant: "destructive",
      });
    }
  }, [razorpayError, toast]);

  const handleSelectPlan = async (planId: string) => {
    if (!user) {
      navigate("/auth");
      return;
    }

    if (planId === "free") {
      toast({
        title: "Already on Free",
        description: "You're currently on the Free plan",
      });
      return;
    }

    if (subscription?.plan_type === planId) {
      toast({
        title: "Current Plan",
        description: `You're already subscribed to ${planId}`,
      });
      return;
    }

    setProcessingPlan(planId);

    try {
      await createSubscription(planId);
    } catch (error) {
      console.error("Error creating subscription:", error);
      toast({
        title: "Error",
        description: "Failed to start checkout. Please try again.",
        variant: "destructive",
      });
    } finally {
      setProcessingPlan(null);
    }
  };

  const currentPlan = subscription?.plan_type || "free";

  return (
    <div className="min-h-screen bg-background">
      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
      </div>

      <div className="container relative z-10 max-w-6xl py-8">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Choose your <span className="gradient-text">plan</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Start free and scale as you grow. All plans include core features.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {plans.map((plan) => {
            const isCurrentPlan = currentPlan === plan.id;
            const isProcessing = processingPlan === plan.id;

            return (
              <Card
                key={plan.id}
                className={`relative overflow-hidden transition-all duration-300 ${
                  plan.popular
                    ? "border-primary shadow-lg shadow-primary/20 scale-105"
                    : "hover:border-muted-foreground/30"
                } ${isCurrentPlan ? "ring-2 ring-accent" : ""}`}
              >
                {plan.popular && (
                  <div className="absolute top-0 right-0">
                    <Badge className="rounded-none rounded-bl-lg bg-primary text-primary-foreground">
                      <Sparkles className="h-3 w-3 mr-1" />
                      Popular
                    </Badge>
                  </div>
                )}
                
                {isCurrentPlan && (
                  <div className="absolute top-0 left-0">
                    <Badge variant="secondary" className="rounded-none rounded-br-lg">
                      Current
                    </Badge>
                  </div>
                )}

                <CardHeader className="pt-8">
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <CardDescription>{plan.description}</CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold">${plan.price}</span>
                    <span className="text-muted-foreground">/month</span>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <ul className="space-y-3">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-accent flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    className="w-full mt-6"
                    variant={plan.popular ? "default" : "outline"}
                    disabled={isCurrentPlan || isProcessing || subLoading}
                    onClick={() => handleSelectPlan(plan.id)}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : isCurrentPlan ? (
                      "Current Plan"
                    ) : plan.price === 0 ? (
                      "Get Started"
                    ) : (
                      "Subscribe"
                    )}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="text-center text-sm text-muted-foreground">
          <p>All plans include a 14-day money-back guarantee.</p>
          <p className="mt-1">
            Secure payments powered by Razorpay.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
