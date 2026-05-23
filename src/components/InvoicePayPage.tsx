import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import type { Invoice } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { FileText, CheckCircle2, Loader2, Lock, Download } from 'lucide-react';
import { generateInvoicePDF } from '@/lib/generateInvoicePDF';

const STRIPE_ACCOUNT_ID = 'acct_1TaD1aHPt1bEmT77';
const stripePromise = loadStripe(
  'pk_live_51OJhJBHdGQpsHqInIzu7c6PzGPSH0yImD4xfpofvxvFZs0VFhPRXZCyEgYkkhOtBOXFWvssYASs851mflwQvjnrl00T6DbUwWZ',
  { stripeAccount: STRIPE_ACCOUNT_ID }
);

interface Props {
  invoiceId: string;
}

const PayForm: React.FC<{ invoice: Invoice; onPaid: () => void }> = ({ invoice, onPaid }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setLoading(true);
    setError(null);

    const { error: payError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
      confirmParams: { return_url: window.location.href }
    });

    if (payError) {
      setError(payError.message || 'Payment failed');
      setLoading(false);
      return;
    }

    if (paymentIntent?.status === 'succeeded') {
      await supabase.functions.invoke('confirm-invoice-payment', {
        body: { invoiceId: invoice.id, paymentIntentId: paymentIntent.id }
      });
      onPaid();
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      {error && <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg">{error}</div>}
      <Button type="submit" disabled={!stripe || loading} className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-base">
        {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</> : <><Lock className="w-4 h-4 mr-2" /> Pay ${Number(invoice.total).toFixed(2)}</>}
      </Button>
      <p className="text-xs text-center text-slate-500">Secured by Stripe · Encrypted end-to-end</p>
    </form>
  );
};

const InvoicePayPage: React.FC<Props> = ({ invoiceId }) => {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [paid, setPaid] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('invoices')
        .select('*, clients(*)')
        .eq('id', invoiceId)
        .single();

      if (error || !data) {
        setError('Invoice not found');
        setLoading(false);
        return;
      }

      setInvoice(data as any);
      if (data.status === 'paid') {
        setPaid(true);
        setLoading(false);
        return;
      }

      const { data: piData, error: piErr } = await supabase.functions.invoke('create-invoice-payment', {
        body: { invoiceId }
      });
      if (piErr || piData?.error) {
        setError(piData?.error || 'Could not initialize payment');
      } else {
        setClientSecret(piData.clientSecret);
      }
      setLoading(false);
    })();
  }, [invoiceId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md text-center bg-white p-8 rounded-2xl border">
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Unable to load invoice</h2>
          <p className="text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!invoice) return null;

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center">
              <FileText className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="font-bold text-slate-900">Invoicely</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => generateInvoicePDF(invoice)}
            className="gap-2"
          >
            <Download className="w-4 h-4" /> Download PDF
          </Button>
        </div>

        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          {/* Header */}
          <div className="px-8 py-6 border-b bg-gradient-to-br from-slate-900 to-slate-800 text-white">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs uppercase text-slate-400 tracking-wide mb-1">Invoice</div>
                <div className="text-2xl font-bold font-mono">{invoice.invoice_number}</div>
              </div>
              <div className="text-right">
                <div className="text-xs uppercase text-slate-400 tracking-wide mb-1">Amount Due</div>
                <div className="text-3xl font-bold font-mono">${Number(invoice.total).toFixed(2)}</div>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="px-8 py-6 border-b">
            <div className="grid grid-cols-2 gap-6 text-sm">
              <div>
                <div className="text-slate-500 text-xs uppercase mb-1">Bill To</div>
                <div className="font-medium text-slate-900">{invoice.clients?.name}</div>
                <div className="text-slate-600">{invoice.clients?.email}</div>
                {invoice.clients?.address && <div className="text-slate-600 whitespace-pre-line mt-1">{invoice.clients.address}</div>}
              </div>
              <div className="text-right">
                <div className="text-slate-500 text-xs uppercase mb-1">Issue Date</div>
                <div className="text-slate-900 mb-2">{invoice.issue_date}</div>
                <div className="text-slate-500 text-xs uppercase mb-1">Due Date</div>
                <div className="text-slate-900">{invoice.due_date}</div>
              </div>
            </div>
          </div>

          {/* Line items */}
          <div className="px-8 py-6 border-b">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr><th className="text-left pb-2">Description</th><th className="text-right pb-2">Qty</th><th className="text-right pb-2">Price</th><th className="text-right pb-2">Total</th></tr>
              </thead>
              <tbody>
                {invoice.line_items.map(item => (
                  <tr key={item.id} className="border-t">
                    <td className="py-3 text-slate-900">{item.description}</td>
                    <td className="py-3 text-right font-mono">{item.quantity}</td>
                    <td className="py-3 text-right font-mono">${Number(item.price).toFixed(2)}</td>
                    <td className="py-3 text-right font-mono font-medium">${(Number(item.quantity) * Number(item.price)).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 space-y-1 text-sm flex flex-col items-end">
              <div className="flex gap-12"><span className="text-slate-600">Subtotal</span><span className="font-mono w-24 text-right">${Number(invoice.subtotal).toFixed(2)}</span></div>
              {Number(invoice.tax_rate) > 0 && (
                <div className="flex gap-12"><span className="text-slate-600">Tax ({invoice.tax_rate}%)</span><span className="font-mono w-24 text-right">${Number(invoice.tax_amount).toFixed(2)}</span></div>
              )}
              <div className="flex gap-12 border-t pt-2 mt-2 font-semibold text-lg"><span>Total</span><span className="font-mono w-24 text-right">${Number(invoice.total).toFixed(2)}</span></div>
            </div>
            {invoice.notes && <div className="mt-6 p-4 bg-slate-50 rounded-lg text-sm text-slate-700 whitespace-pre-line">{invoice.notes}</div>}
          </div>

          {/* Payment */}
          <div className="px-8 py-6">
            {paid ? (
              <div className="text-center py-6">
                <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-9 h-9 text-emerald-600" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-1">Payment Received</h3>
                <p className="text-slate-600 mb-5">Thank you! This invoice has been paid.</p>
                <Button onClick={() => generateInvoicePDF(invoice)} className="bg-slate-900 hover:bg-slate-800 gap-2">
                  <Download className="w-4 h-4" /> Download Receipt (PDF)
                </Button>
              </div>
            ) : clientSecret ? (
              <>
                <h3 className="font-semibold text-slate-900 mb-4">Pay this invoice</h3>
                <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: 'stripe' } }}>
                  <PayForm invoice={invoice} onPaid={() => setPaid(true)} />
                </Elements>
              </>
            ) : (
              <div className="text-center text-slate-500">Payment not available right now.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoicePayPage;
