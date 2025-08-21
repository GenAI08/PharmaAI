import { useState } from "react";
import { Activity, ArrowRight, BarChart3, Shield, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function LandingPage({ onEnterApp }) {
  const [isLoading, setIsLoading] = useState(false);

  const handleEnterApp = () => {
    setIsLoading(true);
    setTimeout(() => {
      onEnterApp();
    }, 1000);
  };

  const features = [
    {
      icon: BarChart3,
      title: "AI-Powered Forecasting",
      description: "Advanced machine learning models for accurate drug demand prediction"
    },
    {
      icon: Shield,
      title: "Compliance & Governance",
      description: "Full audit trails and regulatory compliance for pharmaceutical standards"
    },
    {
      icon: Lightbulb,
      title: "Explainable AI",
      description: "Transparent AI decision-making with detailed reasoning and interpretability"
    }
  ];

  return (
    <div className="h-screen w-full bg-gradient-to-br from-blue-50 via-white to-teal-50 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex-shrink-0 p-4 border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">PharmaAI Oracle</h1>
            <p className="text-xs text-slate-600">Advanced Pharmaceutical Forecasting System</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4 overflow-hidden">
        <div className="w-full max-w-4xl space-y-6">
          {/* Hero Section */}
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-teal-600 rounded-2xl flex items-center justify-center mx-auto shadow-2xl">
              <Activity className="w-8 h-8 text-white" />
            </div>
            
            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Welcome to <span className="bg-gradient-to-r from-blue-600 to-teal-600 bg-clip-text text-transparent">PharmaAI Oracle</span>
              </h1>
              <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
                Harness the power of Agentic AI for pharmaceutical forecasting. Monitor ApoC3 treatments, 
                predict market trends, and ensure regulatory compliance with cutting-edge machine learning.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
              <Button 
                onClick={handleEnterApp}
                disabled={isLoading}
                size="lg"
                className="bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white px-6 py-2 text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200 w-full sm:w-auto"
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Initializing System...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <span>Enter Analytics Platform</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </Button>
              <p className="text-xs text-slate-500">
                Secure • Compliant • AI-Powered
              </p>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {features.map((feature, index) => (
              <Card key={index} className="border-slate-200 hover:shadow-lg transition-shadow duration-200 bg-white/60 backdrop-blur-sm">
                <CardHeader className="text-center pb-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-teal-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <feature.icon className="w-5 h-5 text-blue-600" />
                  </div>
                  <CardTitle className="text-sm text-slate-900">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-center text-slate-600 leading-relaxed text-xs">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Use Case Badge */}
          <div className="bg-white/80 backdrop-blur-sm border border-slate-200 rounded-xl p-4 text-center">
            <div className="inline-flex items-center space-x-2 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full text-xs font-medium mb-2">
              <Activity className="w-3 h-3" />
              <span>Case Study: ApoC3 Treatment Forecasting</span>
            </div>
            <p className="text-slate-600 text-xs max-w-2xl mx-auto">
              Specialized for cardiovascular drug monitoring with real-time patient cohort analysis, 
              market simulation, and regulatory-compliant AI decision tracking.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="flex-shrink-0 p-4 border-t border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="text-center text-xs text-slate-500">
          <p>© 2024 PharmaAI Oracle. Advanced AI for Pharmaceutical Intelligence.</p>
        </div>
      </footer>
    </div>
  );
}

