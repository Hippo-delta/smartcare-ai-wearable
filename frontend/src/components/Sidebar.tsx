import React from 'react';
import {
  LayoutDashboard,
  LineChart,
  Moon,
  AlertTriangle,
  UserCheck,
  Cpu
} from 'lucide-react';

export type NavTab = 'overview' | 'trends' | 'sleep' | 'anomalies' | 'profile' | 'device';

interface NavItem {
  id: NavTab;
  label: string;
  icon: React.ElementType;
  badge?: number | null;
}

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  anomalyCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  anomalyCount
}) => {
  const navItems: NavItem[] = [
    { id: 'overview', label: 'Patient Overview', icon: LayoutDashboard },
    { id: 'trends', label: 'Vitals Monitoring', icon: LineChart },
    { id: 'sleep', label: 'Sleep Analysis', icon: Moon },
    {
      id: 'anomalies',
      label: 'Anomaly Detection',
      icon: AlertTriangle,
      badge: anomalyCount > 0 ? anomalyCount : null
    },
    { id: 'profile', label: 'Patient Profile', icon: UserCheck },
    { id: 'device', label: 'Device & Hardware', icon: Cpu },
  ];

  return (
    <aside className="w-full md:w-60 bg-oat-50/70 border-r border-oat-300 p-4 flex flex-row md:flex-col justify-between shrink-0">
      <div>
        <div className="hidden md:block px-3 py-2 mb-3">
          <p className="text-[11px] font-semibold tracking-wider uppercase text-charcoal-500">
            Navigation
          </p>
        </div>

        <nav className="flex flex-row md:flex-col gap-1 w-full overflow-x-auto md:overflow-visible">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all text-left whitespace-nowrap ${
                  isActive
                    ? 'bg-clay-500 text-white shadow-2xs'
                    : 'text-charcoal-700 hover:bg-oat-200/80 hover:text-charcoal-900'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-charcoal-500'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge ? (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ml-2 ${
                      isActive ? 'bg-clay-700 text-white' : 'bg-clay-100 text-clay-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="hidden md:block pt-4 border-t border-oat-200 text-[11px] text-charcoal-500 px-3 space-y-1">
        <p className="font-medium text-charcoal-700">SmartCare System</p>
        <p>Continuous telemetry &amp; intelligent anomaly screening.</p>
      </div>
    </aside>
  );
};
