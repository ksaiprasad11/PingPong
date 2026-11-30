import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Home,
  Activity,
  Network,
  History,
  ChevronDown,
  ChevronRight,
  User,
  Radio,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

interface SidebarProps {
  activeProblemsCount: number;
  currentUserInitials?: string;
  currentUserName?: string;
  currentUserStatus?: string;
}

export function Sidebar({
  activeProblemsCount,
  currentUserInitials = 'ML',
  currentUserName = 'Maya Lin',
  currentUserStatus = 'On-Call',
}: SidebarProps) {
  const location = useLocation();
  const isHistoryActive = location.pathname.startsWith('/history');
  const [historyOpen, setHistoryOpen] = useState(isHistoryActive);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center justify-between rounded-full px-3.5 py-2.5 text-sm font-medium transition-all duration-200',
      isActive
        ? 'bg-primary text-primary-foreground shadow-sm hover:-translate-y-0.5 hover:shadow-md'
        : 'text-muted-foreground hover:-translate-y-0.5 hover:bg-white/90 hover:text-foreground hover:shadow-sm'
    );

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col justify-between glass-panel-strong rounded-2xl p-4">
      <div className="space-y-5">
        <div className="flex items-center gap-2.5 px-2 pt-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Radio className="h-4 w-4" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-foreground">PingPong</p>
            <p className="text-[11px] text-muted-foreground">Wispr Flow Copilot</p>
          </div>
        </div>

        <Separator />

        <nav className="space-y-1.5">
          <NavLink to="/" end className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <Home className="h-4 w-4" />
              Home
            </span>
          </NavLink>

          <NavLink to="/connections" className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <Activity className="h-4 w-4" />
              Status
            </span>
          </NavLink>

          <NavLink to="/structure" className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <Network className="h-4 w-4" />
              Structure
            </span>
          </NavLink>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setHistoryOpen((prev) => !prev)}
              className={cn(
                'flex w-full items-center justify-between rounded-full px-3.5 py-2.5 text-sm font-medium transition-all duration-200',
                isHistoryActive
                  ? 'bg-primary text-primary-foreground shadow-sm hover:-translate-y-0.5 hover:shadow-md'
                  : 'text-muted-foreground hover:-translate-y-0.5 hover:bg-white/90 hover:text-foreground hover:shadow-sm'
              )}
            >
              <span className="flex items-center gap-2.5">
                <History className="h-4 w-4" />
                History
              </span>
              {historyOpen ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>

            {historyOpen && (
              <div className="ml-3 space-y-1 border-l border-black/10 pl-2.5 pt-1">
                <NavLink
                  to="/history/human"
                  className={({ isActive }) =>
                    cn(
                      'block rounded-lg px-2.5 py-2 text-xs font-medium transition-all duration-200',
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-sm hover:-translate-y-0.5 hover:shadow-md'
                        : 'text-muted-foreground hover:-translate-y-0.5 hover:bg-white/90 hover:text-foreground hover:shadow-sm'
                    )
                  }
                >
                  1. History with Agent and Human
                </NavLink>
                <NavLink
                  to="/history/wispr"
                  className={({ isActive }) =>
                    cn(
                      'block rounded-lg px-2.5 py-2 text-xs font-medium transition-all duration-200',
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-sm hover:-translate-y-0.5 hover:shadow-md'
                        : 'text-muted-foreground hover:-translate-y-0.5 hover:bg-white/90 hover:text-foreground hover:shadow-sm'
                    )
                  }
                >
                  2. Agent with Wispr Flow
                </NavLink>
              </div>
            )}
          </div>
        </nav>
      </div>

      <div className="space-y-3">
        <Separator />
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-200',
              isActive
                ? 'bg-white/90 border border-black/10 shadow-sm hover:-translate-y-0.5 hover:shadow-md'
                : 'border border-transparent hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-sm'
            )
          }
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow-xs">
            {currentUserInitials || <User className="h-4 w-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{currentUserName}</p>
            <p className="truncate text-[11px] text-muted-foreground">{currentUserStatus}</p>
          </div>
        </NavLink>
      </div>
    </aside>
  );
}
