export interface Client {
  id: string;
  user_id: string;
  name: string;
  email: string;
  address?: string;
  phone?: string;
  company?: string;
  created_at: string;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  price: number;
}

export interface Invoice {
  id: string;
  user_id: string;
  client_id: string;
  invoice_number: string;
  issue_date: string;
  due_date: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total: number;
  notes?: string;
  line_items: LineItem[];
  stripe_payment_intent_id?: string;
  paid_at?: string;
  sent_at?: string;
  created_at: string;
  clients?: Client;
}

export interface CompanySettings {
  user_id: string;
  company_name?: string;
  company_email?: string;
  company_address?: string;
  default_tax_rate?: number;
  default_notes?: string;
}
