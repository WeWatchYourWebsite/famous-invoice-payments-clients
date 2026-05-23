import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { Save, CreditCard, CheckCircle2 } from 'lucide-react';

const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [form, setForm] = useState({
    company_name: '', company_email: '', company_address: '',
    default_tax_rate: 0, default_notes: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from('company_settings').select('*').eq('user_id', user.id).maybeSingle();
      if (data) {
        setForm({
          company_name: data.company_name || '',
          company_email: data.company_email || '',
          company_address: data.company_address || '',
          default_tax_rate: Number(data.default_tax_rate) || 0,
          default_notes: data.default_notes || ''
        });
      }
    })();
  }, [user]);

  const save = async () => {
    setLoading(true);
    const { error } = await supabase.from('company_settings').upsert({ user_id: user!.id, ...form });
    setLoading(false);
    if (error) return toast({ title: 'Error', description: error.message, variant: 'destructive' });
    toast({ title: 'Settings saved' });
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-slate-900 mb-2">Settings</h1>
      <p className="text-slate-500 mb-8">Customize your invoice details and payment configuration.</p>

      <div className="bg-white border rounded-2xl p-6 mb-6">
        <h2 className="font-semibold text-lg mb-4">Company Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Company Name</Label>
            <Input value={form.company_name} onChange={e => setForm({ ...form, company_name: e.target.value })} placeholder="Your Company LLC" />
          </div>
          <div>
            <Label>Company Email</Label>
            <Input type="email" value={form.company_email} onChange={e => setForm({ ...form, company_email: e.target.value })} placeholder="billing@yourcompany.com" />
          </div>
          <div className="md:col-span-2">
            <Label>Company Address</Label>
            <Textarea value={form.company_address} onChange={e => setForm({ ...form, company_address: e.target.value })} placeholder="123 Business St, City, State 12345" rows={2} />
          </div>
          <div>
            <Label>Default Tax Rate (%)</Label>
            <Input type="number" min="0" step="0.1" value={form.default_tax_rate} onChange={e => setForm({ ...form, default_tax_rate: parseFloat(e.target.value) || 0 })} />
          </div>
          <div className="md:col-span-2">
            <Label>Default Invoice Notes</Label>
            <Textarea value={form.default_notes} onChange={e => setForm({ ...form, default_notes: e.target.value })} placeholder="Payment is due within 14 days. Thank you for your business!" rows={2} />
          </div>
        </div>
        <Button onClick={save} disabled={loading} className="mt-5 bg-slate-900 hover:bg-slate-800">
          <Save className="w-4 h-4 mr-2" /> {loading ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>

      <div className="bg-white border rounded-2xl p-6">
        <h2 className="font-semibold text-lg mb-2">Payments</h2>
        <p className="text-sm text-slate-500 mb-4">Stripe is connected to securely process invoice payments.</p>
        <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
          <div className="w-10 h-10 rounded-lg bg-emerald-500 flex items-center justify-center">
            <CreditCard className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <div className="font-medium text-slate-900 flex items-center gap-2">
              Stripe Payments <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-sm text-slate-600">Cards processed via Stripe's secure payment infrastructure.</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
