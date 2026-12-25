import { Activity, CalendarCheck, FileHeart, UserCog } from 'lucide-react';
import { NavTab } from '../../types';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

const TABS: { id: NavTab; label: string; ariaLabel: string; icon: typeof CalendarCheck }[] = [
  { id: 'today', label: 'Today', ariaLabel: 'Today tracking', icon: CalendarCheck },
  { id: 'dialysis', label: 'Dialysis', ariaLabel: 'Dialysis sessions', icon: Activity },
  { id: 'labs', label: 'Labs', ariaLabel: 'Labs and medications', icon: FileHeart },
  { id: 'profile', label: 'Profile', ariaLabel: 'Profile and exports', icon: UserCog },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary sections"
      className="fixed bottom-0 inset-x-0 z-30 re-surface-alt border-t"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="max-w-2xl mx-auto grid grid-cols-4">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={tab.ariaLabel}
              data-testid={`nav-${tab.id}`}
              className={`flex flex-col items-center justify-center gap-0.5 px-1 py-2 min-w-0 text-xs font-bold transition-colors ${
                isActive ? 're-nav-active' : ''
              }`}
              style={{
                backgroundColor: isActive ? 'var(--re-accent)' : 'transparent',
                color: isActive ? 'var(--re-accent-text)' : 'var(--re-text)',
                borderRight: '1px solid var(--re-border)',
                minBlockSize: '3.75rem',
              }}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full leading-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
