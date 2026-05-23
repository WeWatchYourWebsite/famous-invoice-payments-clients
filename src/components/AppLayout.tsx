import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Landing from './Landing';
import AuthModal from './AuthModal';
import Sidebar, { View } from './Sidebar';
import Dashboard from './Dashboard';
import ClientsPage from './ClientsPage';
import InvoicesPage from './InvoicesPage';
import SettingsPage from './SettingsPage';
import InvoicePayPage from './InvoicePayPage';

const AppLayout: React.FC = () => {
  const { user, loading } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [view, setView] = useState<View>('dashboard');
  const [newInvoiceCounter, setNewInvoiceCounter] = useState(0);

  // Public payment URL: /?pay=<invoiceId>
  const params = new URLSearchParams(window.location.search);
  const payInvoiceId = params.get('pay');

  if (payInvoiceId) {
    return <InvoicePayPage invoiceId={payInvoiceId} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-400">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <Landing onGetStarted={() => setAuthOpen(true)} />
        <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      </>
    );
  }

  const handleNewInvoice = () => {
    setView('invoices');
    setNewInvoiceCounter(c => c + 1);
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar active={view} onChange={(v) => setView(v)} />
      <main className="flex-1 overflow-y-auto">
        {view === 'dashboard' && <Dashboard onNewInvoice={handleNewInvoice} onViewInvoices={() => setView('invoices')} />}
        {view === 'invoices' && <InvoicesPage openSignal={newInvoiceCounter} />}
        {view === 'clients' && <ClientsPage />}
        {view === 'settings' && <SettingsPage />}
      </main>
    </div>
  );
};

export default AppLayout;
