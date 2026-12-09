import React from 'react';
import { Menu, RefreshCw } from 'lucide-react';
import { ADMIN_ROUTES } from './AdminSidebar';

export { ADMIN_ROUTES };

export function AdminNavbar({ activeRoute, houseProfitConfig, loading, onRefresh, onOpenMobileMenu }) {
  const currentMeta = ADMIN_ROUTES.find((r) => r.id === activeRoute) || ADMIN_ROUTES[0];
  const hpEnabled = Boolean(houseProfitConfig?.houseProfitControlEnabled);
  const hpMode = houseProfitConfig?.houseProfitMode || 'STANDARD_FAIR';

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b1120]/90 backdrop-blur">
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Open navigation sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="truncate text-base font-bold tracking-wide text-white sm:text-lg">
                {currentMeta.label}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  hpEnabled
                    ? 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                    : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {hpEnabled ? `Profit Control: ${hpMode}` : 'Standard Fair (5.26%)'}
              </span>
            </div>
            <p className="truncate text-xs text-slate-400">{currentMeta.description}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>
    </header>
  );
}
