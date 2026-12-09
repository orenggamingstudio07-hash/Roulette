import React, { useCallback, useEffect, useState } from 'react';
import { apiUrl } from './utils/api';
import { AdminSidebar, ADMIN_ROUTES } from './components/layout/AdminSidebar';
import { AdminNavbar } from './components/layout/AdminNavbar';
import { StatusBanner } from './components/layout/StatusBanner';
import { OverviewPage } from './pages/OverviewPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { HouseProfitPage } from './pages/HouseProfitPage';
import { RoundsPage } from './pages/RoundsPage';
import { PlayersPage } from './pages/PlayersPage';
import { LedgersPage } from './pages/LedgersPage';
import { TableConfigPage } from './pages/TableConfigPage';

const VALID_ROUTE_IDS = new Set(ADMIN_ROUTES.map((r) => r.id));

function readRouteFromHash() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return VALID_ROUTE_IDS.has(raw) ? raw : 'overview';
}

export default function App() {
  const [route, setRoute] = useState(readRouteFromHash);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [roundsPage, setRoundsPage] = useState({ items: [], page: 0, size: 20, totalElements: 0, totalPages: 1 });
  const [roundsQuery, setRoundsQuery] = useState({ page: 0, size: 20, search: '', onlyGuarded: false });
  const [players, setPlayers] = useState([]);
  const [ledgersPage, setLedgersPage] = useState({ items: [], page: 0, size: 25, totalElements: 0, totalPages: 1 });
  const [ledgersQuery, setLedgersQuery] = useState({ page: 0, size: 25, username: '', entryType: 'ALL' });
  const [houseProfitConfig, setHouseProfitConfig] = useState(null);
  const [configForm, setConfigForm] = useState({
    tableName: '',
    minBet: 1,
    maxBet: 5000,
    maxStraightBet: 500,
    tableOpen: true,
    provablyFairEnabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [roundsLoading, setRoundsLoading] = useState(false);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  const navigate = useCallback((nextRoute) => {
    const safe = VALID_ROUTE_IDS.has(nextRoute) ? nextRoute : 'overview';
    window.location.hash = `#/${safe}`;
    setRoute(safe);
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(readRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const fetchRoundsPage = useCallback(
    async ({ page = 0, size = 20, search = '', onlyGuarded = false } = {}) => {
      setRoundsQuery({ page, size, search, onlyGuarded });
      setRoundsLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          size: String(size),
          onlyGuarded: String(Boolean(onlyGuarded)),
        });
        if (search.trim()) params.set('search', search.trim());
        const res = await fetch(apiUrl(`/api/admin/rounds/page?${params.toString()}`));
        if (!res.ok) throw new Error('Failed to load paginated rounds');
        setRoundsPage(await res.json());
      } catch (err) {
        setStatusMsg({ type: 'error', text: err.message });
      } finally {
        setRoundsLoading(false);
      }
    },
    []
  );

  const fetchLedgersPage = useCallback(
    async ({ page = 0, size = 25, username = '', entryType = 'ALL' } = {}) => {
      setLedgersQuery({ page, size, username, entryType });
      setLedgerLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), size: String(size) });
        if (username.trim()) params.set('username', username.trim());
        if (entryType && entryType !== 'ALL') params.set('entryType', entryType);
        const res = await fetch(apiUrl(`/api/admin/ledgers/page?${params.toString()}`));
        if (!res.ok) throw new Error('Failed to load wallet ledgers');
        setLedgersPage(await res.json());
      } catch (err) {
        setStatusMsg({ type: 'error', text: err.message });
      } finally {
        setLedgerLoading(false);
      }
    },
    []
  );

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, playersRes, cfgRes, hpRes] = await Promise.all([
        fetch(apiUrl('/api/admin/dashboard')),
        fetch(apiUrl('/api/admin/players')),
        fetch(apiUrl('/api/admin/config')),
        fetch(apiUrl('/api/admin/house-profit')),
      ]);
      if (!dashRes.ok || !playersRes.ok || !cfgRes.ok || !hpRes.ok) {
        throw new Error('Failed to load admin telemetry from backend');
      }
      const [dashData, playersData, cfgData, hpData] = await Promise.all([
        dashRes.json(),
        playersRes.json(),
        cfgRes.json(),
        hpRes.json(),
      ]);
      setDashboard(dashData);
      setPlayers(playersData);
      setConfigForm(cfgData);
      setHouseProfitConfig(hpData);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    fetchRoundsPage({ page: 0, size: 20, search: '', onlyGuarded: false });
    fetchLedgersPage({ page: 0, size: 25, username: '', entryType: 'ALL' });
  }, [fetchAll, fetchRoundsPage, fetchLedgersPage]);

  const handlePlayerAdjust = async (playerId, payload) => {
    setStatusMsg(null);
    try {
      const res = await fetch(apiUrl(`/api/admin/players/${playerId}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to update player');
      }
      setStatusMsg({ type: 'ok', text: 'Player wallet & status updated.' });
      await Promise.all([fetchAll(), fetchLedgersPage(ledgersQuery)]);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setStatusMsg(null);
    try {
      const res = await fetch(apiUrl('/api/admin/config'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...configForm,
          minBet: Number(configForm.minBet),
          maxBet: Number(configForm.maxBet),
          maxStraightBet: Number(configForm.maxStraightBet),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to update table config');
      }
      setStatusMsg({ type: 'ok', text: 'Table configuration saved.' });
      await fetchAll();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleSaveHouseProfit = async (payload) => {
    setStatusMsg(null);
    try {
      const res = await fetch(apiUrl('/api/admin/house-profit'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to update house profit configuration');
      }
      setStatusMsg({
        type: 'ok',
        text: payload.houseProfitControlEnabled
          ? `House Profit Control set to ${payload.houseProfitMode} (${payload.targetHouseProfitPercent}%).`
          : 'House Profit Control disabled — table running in Standard Fair mode.',
      });
      await fetchAll();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <AdminSidebar
        activeRoute={route}
        onNavigate={navigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        houseProfitConfig={houseProfitConfig || dashboard?.houseProfitConfig}
        dashboard={dashboard}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminNavbar
          activeRoute={route}
          houseProfitConfig={houseProfitConfig || dashboard?.houseProfitConfig}
          loading={loading || roundsLoading || ledgerLoading}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onRefresh={() => {
            fetchAll();
            fetchRoundsPage(roundsQuery);
            fetchLedgersPage(ledgersQuery);
          }}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <StatusBanner status={statusMsg} onDismiss={() => setStatusMsg(null)} />

          {route === 'overview' && <OverviewPage dashboard={dashboard} onNavigate={navigate} />}
          {route === 'analytics' && <AnalyticsPage dashboard={dashboard} />}
          {route === 'house-profit' && (
            <HouseProfitPage
              config={houseProfitConfig || dashboard?.houseProfitConfig}
              dashboard={dashboard}
              onSave={handleSaveHouseProfit}
            />
          )}
          {route === 'rounds' && (
            <RoundsPage roundsPage={roundsPage} loading={roundsLoading} onQueryRounds={fetchRoundsPage} />
          )}
          {route === 'players' && <PlayersPage players={players} onAdjustPlayer={handlePlayerAdjust} />}
          {route === 'ledgers' && (
            <LedgersPage ledgersPage={ledgersPage} loading={ledgerLoading} onQueryLedgers={fetchLedgersPage} />
          )}
          {route === 'config' && (
            <TableConfigPage configForm={configForm} onChange={setConfigForm} onSave={handleSaveConfig} />
          )}
        </main>
      </div>
    </div>
  );
}
