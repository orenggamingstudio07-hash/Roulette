import React from 'react';
import { Menu, RefreshCw } from 'lucide-react';
import { ADMIN_ROUTES } from './AdminSidebar';

export { ADMIN_ROUTES };

export function AdminNavbar({ activeRoute, houseProfitConfig, loading, onRefresh, onOpenMobileMenu }) {
  const currentMeta = ADMIN_ROUTES.find((r) => r.id === activeRoute) || ADMIN_ROUTES[0];
  const hpEnabled = Boolean(houseProfitConfig?.houseProfitControlEnabled);
  const hpMode = houseProfitConfig?.houseProfitMode || 'STANDARD_FAIR';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-xs hover:bg-slate-50 hover:text-slate-900 lg:hidden"
            aria-label="Open navigation sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {currentMeta.label}
              </h1>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  hpEnabled
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                }`}
              >
                {hpEnabled ? `Profit Control: ${hpMode}` : 'Standard Fair (5.26%)'}
              </span>
            </div>
            <p className="truncate text-xs text-slate-500">{currentMeta.description}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>
    </header>
  );
}
