import React from 'react';
import {
  BarChart3,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  History,
  LayoutDashboard,
  Settings,
  Shield,
  Sliders,
  Users,
  X,
} from 'lucide-react';
import { formatPercent, formatSignedMoney } from '../../utils/formatters';

export const ADMIN_NAV_GROUPS = [
  {
    group: 'Monitoring',
    items: [
      { id: 'overview', label: 'Overview', description: 'KPIs & live table summary', icon: LayoutDashboard },
      { id: 'analytics', label: 'Analytics', description: 'Edge, bet breakdown & trends', icon: BarChart3 },
      { id: 'rounds', label: 'Rounds & RNG', description: 'Spins, bets & seed audit', icon: History },
    ],
  },
  {
    group: 'Profit & Rules',
    items: [
      { id: 'house-profit', label: 'House Profit', description: 'Margin targets & payout cap', icon: Sliders },
      { id: 'config', label: 'Table Rules', description: 'Bet limits & table status', icon: Settings },
    ],
  },
  {
    group: 'Accounts & Audit',
    items: [
      { id: 'players', label: 'Players', description: 'Balances & status controls', icon: Users },
      { id: 'ledgers', label: 'Wallet Ledgers', description: 'BET / WIN / OPS transactions', icon: BookOpenCheck },
    ],
  },
];

export const ADMIN_ROUTES = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

export function AdminSidebar({
  activeRoute,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  houseProfitConfig,
  dashboard,
}) {
  const hpEnabled = Boolean(houseProfitConfig?.houseProfitControlEnabled);
  const hpMode = houseProfitConfig?.houseProfitMode || 'STANDARD_FAIR';
  const targetPct = houseProfitConfig?.targetHouseProfitPercent ?? 5.26;

  const handleSelect = (id) => {
    onNavigate(id);
    onCloseMobile?.();
  };

  const sidebarContent = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col justify-between bg-white text-slate-800">
        <div>
          {/* Brand */}
          <div className={`flex items-center border-b border-slate-200 px-4 py-4 ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
            <button
              type="button"
              onClick={() => handleSelect('overview')}
              className="flex items-center gap-3 text-left"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-amber-400 shadow-sm">
                <Shield className="h-5 w-5" />
              </div>
              {!isCollapsed ? (
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold tracking-tight text-slate-900">Monte Carlo</p>
                  <p className="truncate text-[11px] font-semibold text-amber-600">Roulette Admin</p>
                </div>
              ) : null}
            </button>

            {isMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </button>
            ) : !isCollapsed ? (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="hidden rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:inline-flex"
                title="Collapse sidebar"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {isCollapsed ? (
            <div className="flex justify-center border-b border-slate-200 py-2">
              <button
                type="button"
                onClick={onToggleCollapse}
                className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                title="Expand sidebar"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : null}

          {/* Navigation Groups */}
          <nav className="space-y-5 px-3 py-5">
            {ADMIN_NAV_GROUPS.map((section) => (
              <div key={section.group}>
                {!isCollapsed ? (
                  <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                    {section.group}
                  </p>
                ) : null}
                <div className="space-y-1">
                  {section.items.map(({ id, label, icon: Icon }) => {
                    const active = activeRoute === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelect(id)}
                        title={isCollapsed ? label : undefined}
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                          isCollapsed ? 'justify-center' : 'justify-start'
                        } ${
                          active
                            ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200 shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-amber-600' : 'text-slate-400'}`} />
                        {!isCollapsed ? <span className="truncate">{label}</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Live House Status */}
        {!isCollapsed ? (
          <div className="border-t border-slate-200 p-4">
            <button
              type="button"
              onClick={() => handleSelect('house-profit')}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition hover:border-amber-300 hover:bg-amber-50/40"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">House Strategy</span>
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    hpEnabled ? 'bg-amber-500 ring-4 ring-amber-500/20' : 'bg-emerald-500 ring-4 ring-emerald-500/20'
                  }`}
                />
              </div>
              <p className="mt-1.5 truncate text-xs font-bold text-slate-900">
                {hpEnabled ? hpMode : 'STANDARD_FAIR'}
              </p>
              <div className="mt-2 flex items-center justify-between font-mono-num text-[11px]">
                <span className="text-slate-500">Target {formatPercent(targetPct)}</span>
                <span className={Number(dashboard?.netGgr ?? 0) >= 0 ? 'font-semibold text-emerald-600' : 'font-semibold text-rose-600'}>
                  {formatSignedMoney(dashboard?.netGgr)}
                </span>
              </div>
            </button>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200 bg-white transition-all duration-200 lg:block ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={onCloseMobile} />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-2xl">
            <div className="h-full overflow-y-auto">{sidebarContent(true)}</div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
