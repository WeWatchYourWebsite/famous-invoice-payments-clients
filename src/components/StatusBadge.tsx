import React from 'react';
import { cn } from '@/lib/utils';

interface Props {
  status: string;
  dueDate?: string;
}

const StatusBadge: React.FC<Props> = ({ status, dueDate }) => {
  const today = new Date().toISOString().split('T')[0];
  let effective = status;
  if (status !== 'paid' && dueDate && dueDate < today) effective = 'overdue';

  const styles: Record<string, string> = {
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    sent: 'bg-blue-50 text-blue-700 border-blue-200',
    draft: 'bg-slate-100 text-slate-700 border-slate-200',
    overdue: 'bg-red-50 text-red-700 border-red-200'
  };

  return (
    <span className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border capitalize', styles[effective] || styles.draft)}>
      {effective}
    </span>
  );
};

export default StatusBadge;
