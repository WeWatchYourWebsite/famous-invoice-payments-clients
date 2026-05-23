import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Invoice } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, FileText, Send, Trash2, Edit2, Copy, Eye, Download } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import StatusBadge from './StatusBadge';
import InvoiceEditor from './InvoiceEditor';
import { generateInvoicePDF } from '@/lib/generateInvoicePDF';
import { cn } from '@/lib/utils';

interface Props {
  openSignal?: number;
}

type Filter = 'all' | 'draft' | 'sent' | 'paid' | 'overdue';

const InvoicesPage: React.FC<Props> = ({ openSignal }) => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('invoices')
      .select('*, clients(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setInvoices((data as any) || []);
  };

  useEffect(() => { load(); }, [user]);
  useEffect(() => { if (openSignal && openSignal > 0) { setEditing(null); setEditorOpen(true); } }, [openSignal]);

  const today = new Date().toISOString().split('T')[0];
  const filtered = invoices.filter(inv => {
    const matchSearch = !search ||
      inv.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
      (inv.clients?.name || '').toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;
    if (filter === 'all') return true;
    if (filter === 'overdue') return inv.status !== 'paid' && inv.due_date < today;
    return inv.status === filter;
  });

  const counts = {
    all: invoices.length,
    draft: invoices.filter(i => i.status === 'draft').length,
    sent: invoices.filter(i => i.status === 'sent').length,
    paid: invoices.filter(i => i.status === 'paid').length,
    overdue: invoices.filter(i => i.status !== 'paid' && i.due_date < today).length
  };

  const sendInvoice = async (inv: Invoice) => {
    const paymentUrl = `${window.location.origin}/?pay=${inv.id}`;
    const { error } = await supabase.functions.invoke('send-invoice-email', {
      body: { invoiceId: inv.id, paymentUrl }
    });
    if (error) return toast({ title: 'Error', description: error.message, variant: 'destructive' });
    toast({ title: 'Invoice sent', description: `Payment link copied to clipboard` });
    navigator.clipboard?.writeText(paymentUrl);
    load();
  };

  const copyLink = (inv: Invoice) => {
    const url = `${window.location.origin}/?pay=${inv.id}`;
    navigator.clipboard?.writeText(url);
    toast({ title: 'Link copied', description: url });
  };

  const remove = async (inv: Invoice) => {
    if (!confirm(`Delete ${inv.invoice_number}?`)) return;
    await supabase.from('invoices').delete().eq('id', inv.id);
    toast({ title: 'Invoice deleted' });
    load();
  };

  const openPay = (inv: Invoice) => {
    window.open(`/?pay=${inv.id}`, '_blank');
  };

  const downloadPDF = async (inv: Invoice) => {
    try {
      await generateInvoicePDF(inv);
      toast({ title: 'PDF downloaded', description: `${inv.invoice_number}.pdf saved to your device.` });
    } catch (e: any) {
      toast({ title: 'PDF error', description: e?.message || 'Could not generate PDF', variant: 'destructive' });
    }
  };

  const tabs: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'draft', label: 'Drafts' },
    { id: 'sent', label: 'Sent' },
    { id: 'paid', label: 'Paid' },
    { id: 'overdue', label: 'Overdue' }
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Invoices</h1>
          <p className="text-slate-500 mt-1">Manage and send invoices to your clients</p>
        </div>
        <Button onClick={() => { setEditing(null); setEditorOpen(true); }} className="bg-slate-900 hover:bg-slate-800">
          <Plus className="w-4 h-4 mr-2" /> New Invoice
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by number or client..." className="pl-10 h-11" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4 border-b">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium border-b-2 transition-all -mb-px',
              filter === t.id
                ? 'border-emerald-500 text-emerald-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            )}
          >
            {t.label} <span className="ml-1 text-xs text-slate-400">({counts[t.id]})</span>
          </button>
        ))}
      </div>

      <div className="bg-white border rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-16 text-center">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 mb-4">{invoices.length === 0 ? 'No invoices yet.' : 'No invoices match your filter.'}</p>
            {invoices.length === 0 && (
              <Button onClick={() => setEditorOpen(true)} className="bg-slate-900 hover:bg-slate-800">Create Your First Invoice</Button>
            )}
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="text-left px-6 py-3 font-medium">Invoice</th>
                <th className="text-left px-6 py-3 font-medium">Client</th>
                <th className="text-left px-6 py-3 font-medium">Issue</th>
                <th className="text-left px-6 py-3 font-medium">Due</th>
                <th className="text-right px-6 py-3 font-medium">Amount</th>
                <th className="text-left px-6 py-3 font-medium">Status</th>
                <th className="text-right px-6 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map(inv => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-mono font-medium text-slate-900">{inv.invoice_number}</td>
                  <td className="px-6 py-4">
                    <div className="font-medium">{inv.clients?.name || 'Unknown'}</div>
                    <div className="text-xs text-slate-500">{inv.clients?.email}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{inv.issue_date}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">{inv.due_date}</td>
                  <td className="px-6 py-4 text-right font-mono font-semibold">${Number(inv.total).toFixed(2)}</td>
                  <td className="px-6 py-4"><StatusBadge status={inv.status} dueDate={inv.due_date} /></td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openPay(inv)} title="Preview" className="p-1.5 hover:bg-slate-100 rounded text-slate-500"><Eye className="w-4 h-4" /></button>
                      <button onClick={() => downloadPDF(inv)} title="Download PDF" className="p-1.5 hover:bg-slate-100 rounded text-slate-500"><Download className="w-4 h-4" /></button>
                      <button onClick={() => copyLink(inv)} title="Copy link" className="p-1.5 hover:bg-slate-100 rounded text-slate-500"><Copy className="w-4 h-4" /></button>
                      {inv.status !== 'paid' && (
                        <button onClick={() => sendInvoice(inv)} title="Send" className="p-1.5 hover:bg-emerald-50 rounded text-emerald-600"><Send className="w-4 h-4" /></button>
                      )}
                      <button onClick={() => { setEditing(inv); setEditorOpen(true); }} title="Edit" className="p-1.5 hover:bg-slate-100 rounded text-slate-500"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => remove(inv)} title="Delete" className="p-1.5 hover:bg-red-50 rounded text-red-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <InvoiceEditor open={editorOpen} editing={editing} onClose={() => setEditorOpen(false)} onSaved={load} />
    </div>
  );
};

export default InvoicesPage;
