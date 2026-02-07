import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Check, ArrowRight } from "lucide-react";

const plans = [
  {
    name: "Free",
    price: "$0",
    description: "Perfect for getting started",
    features: ["3 projects", "10 components", "50MB storage", "Community support"],
    popular: false,
  },
  {
    name: "Pro",
    price: "$12",
    period: "/month",
    description: "For serious developers",
    features: ["25 projects", "100 components", "5GB storage", "Team collaboration", "Priority support"],
    popular: true,
  },
  {
    name: "Team",
    price: "$29",
    period: "/month",
    description: "For growing teams",
    features: ["Unlimited projects", "Unlimited components", "50GB storage", "Advanced collaboration", "24/7 support"],
    popular: false,
  },
];

export function PricingPreview() {
  return (
    <section className="py-32 relative bg-gradient-subtle">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16 animate-fade-in">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Simple, transparent <span className="bg-gradient-to-r from-white via-zinc-300 to-white bg-clip-text text-transparent">pricing</span>
          </h2>
          <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
            Start free, upgrade when you need more
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {plans.map((plan, index) => (
            <div
              key={index}
              className={`relative glass-panel rounded-xl p-6 animate-scale-in hover:scale-[1.02] transition-all duration-300 ${
                plan.popular
                  ? "border-2 border-white/30 shadow-[0_0_30px_rgba(255,255,255,0.1)]"
                  : "hover:bg-zinc-800/80"
              }`}
              style={{ animationDelay: `${index * 0.15}s`, animationFillMode: 'both' }}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="px-3 py-1 text-xs font-semibold bg-white text-black rounded-full">
                    Most Popular
                  </span>
                </div>
              )}
              
              <div className="text-center mb-6">
                <h3 className="text-xl font-semibold mb-2 text-white">{plan.name}</h3>
                <div className="flex items-baseline justify-center gap-1">
                  <span className="text-4xl font-bold text-white">{plan.price}</span>
                  {plan.period && (
                    <span className="text-zinc-400">{plan.period}</span>
                  )}
                </div>
                <p className="text-sm text-zinc-400 mt-2">
                  {plan.description}
                </p>
              </div>

              <ul className="space-y-3 mb-6">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                    <span className="text-zinc-300">{feature}</span>
                  </li>
                ))}
              </ul>

              <Link to="/pricing">
                <Button
                  variant={plan.popular ? "hero" : "outline"}
                  className="w-full"
                >
                  Get Started
                </Button>
              </Link>
            </div>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link to="/pricing">
            <Button variant="ghost" className="group">
              View full pricing details
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
