import ForecastScreen from "@/components/screens/ForecastScreen";
import GovernanceLogs from "@/components/screens/GovernanceLogs";
import ScenarioSimulator from "@/components/screens/ScenarioSimulator";
import Explainability from "@/components/screens/Explainability";
import AgentForecast from "@/components/screens/AgentForecast";
import Dashboard from "@/components/screens/Dashboard";

export const DashboardContent = ({ activeScreen }) => {
  const ScreenWrapper = ({ children }) => (
    <div className="h-full overflow-y-auto p-6">
      {children}
    </div>
  );

  switch (activeScreen) {
    case "forecast":
      return (
        <ScreenWrapper>
          <ForecastScreen />
        </ScreenWrapper>
      );
    case "scenario":
      return (
        <ScreenWrapper>
          <ScenarioSimulator />
        </ScreenWrapper>
      );
    case "governance":
      return (
        <ScreenWrapper>
          <GovernanceLogs />
        </ScreenWrapper>
      );
    case "explain":
      return (
        <ScreenWrapper>
          <Explainability />
        </ScreenWrapper>
      );
    case "agent":
      return (
        <div className="h-full overflow-hidden p-0">
          <AgentForecast />
        </div>
      );
    case "dashboard":
    default:
      return (
        <ScreenWrapper>
          <Dashboard />
        </ScreenWrapper>
      );
  }
};

