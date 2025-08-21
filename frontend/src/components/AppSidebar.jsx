import { useState, useMemo, useEffect } from 'react';
import { 
  FiBarChart2, 
  FiActivity, 
  FiSettings,
  FiUser,
  FiHelpCircle
} from 'react-icons/fi';
import { 
  Activity, 
  ChevronLeft, 
  ChevronRight,
  Gauge,
  Telescope,
  FlaskConical,
  Search,
  ShieldCheck
} from 'lucide-react';

export const AppSidebar = ({ activeScreen, setActiveScreen }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [showTooltip, setShowTooltip] = useState(null);
  const [isHovering, setIsHovering] = useState(false);

  // Debounce tooltip to prevent flickering
  useEffect(() => {
    let timer;
    if (isHovering) {
      timer = setTimeout(() => setShowTooltip(true), 300);
    } else {
      setShowTooltip(false);
    }
    return () => clearTimeout(timer);
  }, [isHovering]);

  const items = useMemo(() => [
    { 
      id: "dashboard", 
      label: "Dashboard", 
      Icon: Gauge,
      description: "Overview of key metrics" 
    },
    { 
      id: "forecast", 
      label: "Forecast", 
      Icon: Telescope,
      description: "Predictive analytics" 
    },
    { 
      id: "scenario", 
      label: "Scenarios", 
      Icon: FlaskConical,
      description: "Run simulations" 
    },
    { 
      id: "explain", 
      label: "Explainability", 
      Icon: Search,
      description: "Model insights" 
    },
    { 
      id: "agent", 
      label: "AI Agent", 
      Icon: FiActivity,
      description: "AI assistant" 
    },
    { 
      id: "governance", 
      label: "Compliance", 
      Icon: ShieldCheck,
      description: "Regulatory tools" 
    },
  ], []);

  const bottomItems = useMemo(() => [
    { id: "settings", label: "Settings", Icon: FiSettings },
    { id: "profile", label: "Profile", Icon: FiUser },
    { id: "help", label: "Help", Icon: FiHelpCircle },
  ], []);

  return (
    <aside 
      className={`
        ${collapsed ? "w-16" : "w-64"}
        bg-white border-r border-gray-100
        transition-all duration-300 ease-in-out
        flex flex-col h-full relative
        shadow-sm
      `}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-100">
        <div className={`
          w-10 h-10 rounded-xl 
          flex items-center justify-center 
          bg-gradient-to-br from-blue-600 to-teal-500 
          shadow-md flex-shrink-0
          ${collapsed ? 'mx-auto' : ''}
        `}>
          <Activity className="w-5 h-5 text-white" />
        </div>
        
        {!collapsed && (
          <div className="flex flex-col">
            <span className="text-lg font-bold text-gray-900">PharmaAI</span>
            <span className="text-xs text-gray-500 font-medium">Research Platform</span>
          </div>
        )}
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-2 py-4 overflow-y-auto">
        <ul className="space-y-1">
          {items.map(({ id, label, Icon, description }) => (
            <li key={id}>
              <div className="relative">
                {collapsed && (
                  <div 
                    className={`
                      absolute left-full ml-3 px-2 py-1
                      bg-gray-800 text-white text-xs rounded
                      transition-opacity duration-200
                      ${showTooltip === id ? 'opacity-100' : 'opacity-0 pointer-events-none'}
                      z-50 shadow-lg
                      whitespace-nowrap
                    `}
                    onMouseEnter={() => setIsHovering(true)}
                    onMouseLeave={() => setIsHovering(false)}
                  >
                    <div className="font-medium">{label}</div>
                    <div className="text-gray-300">{description}</div>
                  </div>
                )}
                <button
                  onMouseEnter={() => { 
                    setIsHovering(true); 
                    setShowTooltip(id); 
                  }}
                  onMouseLeave={() => setIsHovering(false)}
                  className={`
                    w-full px-3 py-3 rounded-lg
                    text-sm flex items-center gap-3
                    text-left transition-all duration-200
                    group
                    ${activeScreen === id 
                      ? "bg-blue-50 text-blue-700"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }
                    ${collapsed ? 'justify-center' : ''}
                  `}
                  onClick={() => setActiveScreen(id)}
                >
                  <div className={`
                    flex items-center justify-center 
                    w-5 h-5 flex-shrink-0
                    ${activeScreen === id ? 'text-blue-600' : 'text-gray-500'}
                  `}>
                    <Icon className="w-5 h-5" />
                  </div>
                  {!collapsed && (
                    <>
                      <span className="font-medium">{label}</span>
                      {description && (
                        <span className="text-xs text-gray-400 ml-auto">
                          →
                        </span>
                      )}
                    </>
                  )}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </nav>

      {/* Secondary Navigation */}
      <div className="px-2 py-2 border-t border-gray-100">
        <ul className="space-y-1">
          {bottomItems.map(({ id, label, Icon }) => (
            <li key={id}>
              <button
                className={`
                  w-full px-3 py-2.5 rounded-lg
                  text-sm flex items-center gap-3
                  ${collapsed ? 'justify-center' : ''}
                  text-gray-600 hover:bg-gray-50 hover:text-gray-900
                `}
                onClick={() => setActiveScreen(id)}
              >
                <Icon className={`
                  w-4 h-4 
                  ${activeScreen === id ? 'text-blue-600' : 'text-gray-500'}
                `} />
                {!collapsed && <span>{label}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Collapse/Expand Button */}
      <div className="p-3 border-t border-gray-100">
        <button
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`
            w-full h-10 rounded-lg 
            bg-gray-50 hover:bg-gray-100 
            text-gray-600 hover:text-gray-800 
            transition-all duration-200 
            flex items-center justify-center
            ${collapsed ? '' : 'justify-between px-3'}
          `}
          onClick={() => setCollapsed((v) => !v)}
        >
          {!collapsed && (
            <span className="text-xs text-gray-500">Collapse</span>
          )}
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>
    </aside>
  );
};
