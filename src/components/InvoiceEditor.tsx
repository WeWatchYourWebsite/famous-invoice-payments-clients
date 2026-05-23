import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Client, Invoice, LineItem } from '@/lib/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Send } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editing?: Invoice | null;
}

const newItem = (): LineItem => ({ id: crypto.randomUUID(), description: '', quantity: 1, price: 0 });

const InvoiceEditor: React.FC<Props> = ({ open, onClose, onSaved, editing }) => {
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [items, setItems] = useState<LineItem[]>([newItem()]);
  const [taxRate, setTaxRate] = useState(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user || !open) return;
    supabase.from('clients').select('*').eq('user_id', user.id).then(({ data }) => setClients((data as any) || []));
  }, [user, open]);

  useEffect(() => {
    if (editing) {
      setClientId(editing.client_id);
      setInvoiceNumber(editing.invoice_number);
      setIssueDate(editing.issue_date);
      setDueDate(editing.due_date);
      setItems(editing.line_items?.length ? editing.line_items : [newItem()]);
      setTaxRate(Number(editing.tax_rate));
      setNotes(editing.notes || '');
    } else if (open) {
      const num = `INV-${Date.now().toString().slice(-6)}`;
      setInvoiceNumber(num);
      setClientId('');
      const due = new Date();
      due.setDate(due.getDate() + 14);
      setDueDate(due.toISOString().split('T')[0]);
      setItems([newItem()]);
      setTaxRate(0);
      setNotes('');
    }
  }, [editing, open]);

  const subtotal = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.price) || 0), 0);
  const taxAmount = subtotal * (taxRate / 100);
  const total = subtotal + taxAmount;

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setItems(items.map(i => i.id === id ? { ...i, ...patch } : i));
  };

  const save = async (alsoSend = false) => {
    if (!clientId) return toast({ title: 'Select a client', variant: 'destructive' });
    if (!dueDate) return toast({ title: 'Set a due date', variant: 'destructive' });
    if (items.length === 0 || !items[0].description) return toast({ title: 'Add at least one line item', variant: 'destructive' });

    setSaving(true);
    const payload = {
      user_id: user!.id,
      client_id: clientId,
      invoice_number: invoiceNumber,
      issue_date: issueDate,
      due_date: dueDate,
      line_items: items,
      subtotal,
      tax_rate: taxRate,
      tax_amount: taxAmount,
      total,
      notes,
      status: editing?.status || 'draft'
    };

    let invoiceId = editing?.id;
    if (editing) {
      const { error } = await supabase.from('invoices').update(payload).eq('id', editing.id);
      if (error) { setSaving(false); return toast({ title: 'Error', description: error.message, variant: 'destructive' }); }
    } else {
      const { data, error } = await supabase.from('invoices').insert(payload).select('id').single();
      if (error) { setSaving(false); return toast({ title: 'Error', description: error.message, variant: 'destructive' }); }
      invoiceId = data.id;
    }

    if (alsoSend && invoiceId) {
      const paymentUrl = `${window.location.origin}/?pay=${invoiceId}`;
      await supabase.functions.invoke('send-invoice-email', {
        body: { invoiceId, paymentUrl }
      });
      toast({ title: 'Invoice sent!', description: `Payment link: ${paymentUrl}` });
    } else {
      toast({ title: editing ? 'Invoice updated' : 'Invoice saved as draft' });
    }
    setSaving(false);
    onSaved();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${editing.invoice_number}` : 'New Invoice'}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Invoice Number</Label>
            <Input value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} className="font-mono" />
          </div>
          <div>
            <Label>Client</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
              <SelectContent>
                {clients.length === 0 && <div className="p-3 text-sm text-slate-500">No clients yet — add one first.</div>}
                {clients.map(c => <SelectItem key={c.id} value={c.id}>{c.name} ({c.email})</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Issue Date</Label>
            <Input type="date" value={issueDate} onChange={e => setIssueDate(e.target.value)} />
          </div>
          <div>
            <Label>Due Date</Label>
            <Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
          </div>
        </div>

        <div className="mt-4">
          <Label>Line Items</Label>
          <div className="border rounded-lg overflow-hidden mt-2">
            <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-slate-50 text-xs font-medium text-slate-600 uppercase">
              <div className="col-span-6">Description</div>
              <div className="col-span-2 text-right">Qty</div>
              <div className="col-span-2 text-right">Price</div>
              <div className="col-span-2 text-right">Amount</div>
            </div>
            {items.map(item => (
              <div key={item.id} className="grid grid-cols-12 gap-2 px-3 py-2 border-t items-center">
                <div className="col-span-6">
                  <Input value={item.description} onChange={e => updateItem(item.id, { description: e.target.value })} placeholder="Service or product" className="border-0 shadow-none focus-visible:ring-1" />
                </div>
                <div className="col-span-2">
                  <Input type="number" min="0" step="any" value={item.quantity} onChange={e => updateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })} className="text-right border-0 shadow-none focus-visible:ring-1" />
                </div>
                <div className="col-span-2">
                  <Input type="number" min="0" step="0.01" value={item.price} onChange={e => updateItem(item.id, { price: parseFloat(e.target.value) || 0 })} className="text-right border-0 shadow-none focus-visible:ring-1" />
                </div>
                <div className="col-span-1 text-right font-mono text-sm">
                  ${(Number(item.quantity) * Number(item.price)).toFixed(2)}
                </div>
                <div className="col-span-1 flex justify-end">
                  <button onClick={() => setItems(items.filter(i => i.id !== item.id))} className="text-slate-400 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setItems([...items, newItem()])} className="mt-2">
            <Plus className="w-4 h-4 mr-1" /> Add line item
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <Label>Notes / Payment Terms</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Thank you for your business!" rows={3} />
          </div>
          <div className="bg-slate-50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-mono">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-2">
                <span className="text-slate-600">Tax</span>
                <Input type="number" min="0" step="0.1" value={taxRate} onChange={e => setTaxRate(parseFloat(e.target.value) || 0)} className="h-7 w-16 text-right" />
                <span className="text-slate-600">%</span>
              </div>
              <span className="font-mono">${taxAmount.toFixed(2)}</span>
            </div>
            <div className="border-t pt-2 flex justify-between font-semibold">
              <span>Total</span>
              <span className="font-mono text-lg text-slate-900">${total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="outline" onClick={() => save(false)} disabled={saving}>Save Draft</Button>
          <Button onClick={() => save(true)} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
            <Send className="w-4 h-4 mr-2" /> {saving ? 'Saving...' : 'Save & Send'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InvoiceEditor;
