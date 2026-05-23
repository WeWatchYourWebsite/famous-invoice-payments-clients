import React from 'react';
import { Button } from '@/components/ui/button';
import { FileText, CheckCircle2, CreditCard, Users, BarChart3, Mail, Zap, Shield } from 'lucide-react';

interface Props {
  onGetStarted: () => void;
}

const Landing: React.FC<Props> = ({ onGetStarted }) => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Nav */}
      <nav className="border-b bg-white/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-gradient-to-br from-slate-800 to-slate-900 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="font-bold text-lg">Invoicely</span>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={onGetStarted}>Sign In</Button>
            <Button onClick={onGetStarted} className="bg-slate-900 hover:bg-slate-800">Get Started</Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 pt-20 pb-24 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 border border-emerald-200 rounded-full text-sm text-emerald-700 mb-6">
          <Zap className="w-4 h-4" />
          <span>Get paid faster with Stripe-powered invoices</span>
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-slate-900 mb-6">
          Invoicing made
          <span className="block bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
            beautifully simple
          </span>
        </h1>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-10">
          Create professional invoices, send them to clients, and get paid online — all from one elegant dashboard.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Button size="lg" onClick={onGetStarted} className="bg-slate-900 hover:bg-slate-800 h-12 px-8 text-base">
            Start Free Today
          </Button>
          <Button size="lg" variant="outline" onClick={onGetStarted} className="h-12 px-8 text-base">
            View Demo
          </Button>
        </div>

        {/* Metric cards preview */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {[
            { label: 'Total Paid', value: '$48,290', color: 'emerald' },
            { label: 'Pending', value: '$12,450', color: 'amber' },
            { label: 'This Month', value: '$8,720', color: 'blue' }
          ].map((m, i) => (
            <div key={i} className="bg-white border rounded-2xl p-6 shadow-sm hover:shadow-md transition-all">
              <div className="text-sm text-slate-500 mb-2">{m.label}</div>
              <div className="text-3xl font-bold font-mono text-slate-900">{m.value}</div>
              <div className={`mt-3 h-1 w-12 rounded-full bg-${m.color}-500`} />
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-slate-900 text-white py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Everything you need to get paid</h2>
            <p className="text-slate-400 text-lg">From draft to deposit in just a few clicks</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Users, title: 'Client Management', desc: 'Store unlimited client profiles with contact details.' },
              { icon: FileText, title: 'Smart Invoices', desc: 'Dynamic line items, automatic tax calculations.' },
              { icon: Mail, title: 'Email Delivery', desc: 'Send branded invoice links directly to clients.' },
              { icon: CreditCard, title: 'Online Payments', desc: 'Accept card payments instantly via Stripe.' },
              { icon: BarChart3, title: 'Live Dashboard', desc: 'Track paid, pending, and overdue invoices.' },
              { icon: CheckCircle2, title: 'Auto Status Updates', desc: 'Invoices marked paid the moment money lands.' },
              { icon: Shield, title: 'Bank-Level Security', desc: 'Encrypted data with row-level access control.' },
              { icon: Zap, title: 'Lightning Fast', desc: 'Create and send invoices in under a minute.' }
            ].map((f, i) => (
              <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 hover:bg-slate-800 transition-all">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-emerald-400" />
                </div>
                <h3 className="font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 text-center">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-slate-900 mb-4">Ready to get paid faster?</h2>
          <p className="text-lg text-slate-600 mb-8">Join thousands of freelancers and small businesses using Invoicely.</p>
          <Button size="lg" onClick={onGetStarted} className="bg-slate-900 hover:bg-slate-800 h-12 px-8">
            Create Your Free Account
          </Button>
        </div>
      </section>

      <footer className="border-t bg-slate-50 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-slate-900 rounded flex items-center justify-center">
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <span>© 2026 Invoicely. All rights reserved.</span>
          </div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-slate-900">Privacy</a>
            <a href="#" className="hover:text-slate-900">Terms</a>
            <a href="#" className="hover:text-slate-900">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
