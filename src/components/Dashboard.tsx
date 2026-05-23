import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Invoice } from '@/lib/types';
import { DollarSign, Clock, AlertCircle, FileText, TrendingUp, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import StatusBadge from './StatusBadge';

interface Props {
  onNewInvoice: () => void;
  onViewInvoices: () => void;
}

const Dashboard: React.FC<Props> = ({ onNewInvoice, onViewInvoices }) => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from('invoices')
        .select('*, clients(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      setInvoices((data as any) || []);
      setLoading(false);
    })();
  }, [user]);

  const totalPaid = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + Number(i.total), 0);
  const totalPending = invoices.filter(i => i.status === 'sent' || i.status === 'draft').reduce((s, i) => s + Number(i.total), 0);
  const today = new Date().toISOString().split('T')[0];
  const totalOverdue = invoices.filter(i => i.status !== 'paid' && i.due_date < today).reduce((s, i) => s + Number(i.total), 0);
  const thisMonth = invoices.filter(i => {
    const d = new Date(i.paid_at || i.created_at);
    const now = new Date();
    return i.status === 'paid' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).reduce((s, i) => s + Number(i.total), 0);

  const cards = [
    { label: 'Total Paid', value: totalPaid, icon: DollarSign, color: 'emerald', bg: 'bg-emerald-50', text: 'text-emerald-600', accent: 'bg-emerald-500' },
    { label: 'Pending', value: totalPending, icon: Clock, color: 'amber', bg: 'bg-amber-50', text: 'text-amber-600', accent: 'bg-amber-500' },
    { label: 'Overdue', value: totalOverdue, icon: AlertCircle, color: 'red', bg: 'bg-red-50', text: 'text-red-600', accent: 'bg-red-500' },
    { label: 'This Month', value: thisMonth, icon: TrendingUp, color: 'blue', bg: 'bg-blue-50', text: 'text-blue-600', accent: 'bg-blue-500' }
  ];

  const recent = invoices.slice(0, 6);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 mt-1">Welcome back — here's your invoice overview.</p>
        </div>
        <Button onClick={onNewInvoice} className="bg-slate-900 hover:bg-slate-800">
          <FileText className="w-4 h-4 mr-2" /> New Invoice
        </Button>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {cards.map((c, i) => (
          <div key={i} className="bg-white border rounded-2xl p-6 hover:shadow-md transition-all relative overflow-hidden">
            <div className={`absolute top-0 left-0 right-0 h-1 ${c.accent}`} />
            <div className="flex items-start justify-between mb-4">
              <div className={`w-10 h-10 rounded-lg ${c.bg} flex items-center justify-center`}>
                <c.icon className={`w-5 h-5 ${c.text}`} />
              </div>
            </div>
            <div className="text-sm text-slate-500">{c.label}</div>
            <div className="text-3xl font-bold font-mono text-slate-900 mt-1">
              ${c.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        ))}
      </div>

      {/* Recent invoices */}
      <div className="bg-white border rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recent Invoices</h2>
          <button onClick={onViewInvoices} className="text-sm text-emerald-600 hover:underline flex items-center gap-1">
            View all <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
        {loading ? (
          <div className="p-12 text-center text-slate-400">Loading...</div>
        ) : recent.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 mb-4">No invoices yet. Create your first one!</p>
            <Button onClick={onNewInvoice} className="bg-slate-900 hover:bg-slate-800">Create Invoice</Button>
          </div>
        ) : (
          <div className="divide-y">
            {recent.map((inv) => (
              <div key={inv.id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                    <FileText className="w-5 h-5 text-slate-600" />
                  </div>
                  <div>
                    <div className="font-medium text-slate-900">{inv.invoice_number}</div>
                    <div className="text-sm text-slate-500">{inv.clients?.name || 'Unknown'} · Due {inv.due_date}</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="font-mono font-semibold">${Number(inv.total).toFixed(2)}</div>
                  </div>
                  <StatusBadge status={inv.status} dueDate={inv.due_date} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
