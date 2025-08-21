import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { DashboardContent } from "@/components/DashboardContent";
import { LandingPage } from "@/components/LandingPage";
import { useState } from "react";

const Index = () => {
  const [activeScreen, setActiveScreen] = useState("dashboard");
  const [showLanding, setShowLanding] = useState(true);

  const handleEnterApp = () => {
    setShowLanding(false);
  };

  if (showLanding) {
    return <LandingPage onEnterApp={handleEnterApp} />;
  }

  return (
    <SidebarProvider>
      <div className="h-screen flex w-full bg-gradient-to-br from-blue-50 via-white to-teal-50 overflow-hidden">
        <AppSidebar activeScreen={activeScreen} setActiveScreen={setActiveScreen} />
        <main className="flex-1 overflow-hidden">
          <DashboardContent activeScreen={activeScreen} />
        </main>
      </div>
    </SidebarProvider>
  );
};

export default Index;

