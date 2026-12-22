import {
  Camera,
  CalendarCheck2,
  History,
  ShieldCheck,
  Plus,
} from 'lucide-react';

export type AppView = 'analyze' | 'plan' | 'history' | 'safety';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onNewCheckIn: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: typeof Camera }> = [
  { id: 'analyze', label: 'Analyze', icon: Camera },
  { id: 'plan', label: 'Plan', icon: CalendarCheck2 },
  { id: 'history', label: 'History', icon: History },
  { id: 'safety', label: 'Safety Guide', icon: ShieldCheck },
];

export function Header({ activeView, onNavigate, onNewCheckIn }: HeaderProps) {
  return (
    <>
      <header className="no-print sticky top-0 z-30 h-14 border-b border-slate-800/80 bg-[#0B1120]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate('analyze')}
            className="font-display text-lg font-semibold tracking-tight text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md"
          >
            GymBuddy
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-sm ${
                    isActive
                      ? 'text-sky-400'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-sky-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onNewCheckIn}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 transition-colors hover:bg-sky-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Check-in</span>
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile navigation"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 h-14 border-t border-slate-800/80 bg-[#0B1120]/95 backdrop-blur-md"
      >
        <div className="grid h-full grid-cols-4 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400 ${
                  isActive
                    ? 'text-sky-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                <span>{item.id === 'safety' ? 'Safety' : item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
