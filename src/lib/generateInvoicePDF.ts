import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from '@/lib/supabase';
import type { Invoice, CompanySettings } from '@/lib/types';

/**
 * Generates and downloads a professional PDF for an invoice.
 * Pulls company settings (if available) for branding.
 */
export async function generateInvoicePDF(invoice: Invoice): Promise<void> {
  // Brand palette
  const NAVY: [number, number, number] = [30, 41, 59]; // slate-800
  const EMERALD: [number, number, number] = [16, 185, 129];
  const MUTED: [number, number, number] = [100, 116, 139]; // slate-500
  const LIGHT_BG: [number, number, number] = [248, 250, 252];
  const TEXT: [number, number, number] = [15, 23, 42];

  // Optionally fetch company settings for the invoice owner
  let settings: CompanySettings | null = null;
  try {
    const { data } = await supabase
      .from('company_settings')
      .select('*')
      .eq('user_id', invoice.user_id)
      .maybeSingle();
    if (data) settings = data as CompanySettings;
  } catch {
    // ignore - the public payer route doesn't have access; we'll use defaults
  }

  const companyName = settings?.company_name || 'Invoicely';
  const companyEmail = settings?.company_email || '';
  const companyAddress = settings?.company_address || '';

  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;

  // ===== Header bar =====
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 110, 'F');

  // Logo mark (rounded square with monogram)
  doc.setFillColor(...EMERALD);
  doc.roundedRect(margin, 32, 44, 44, 8, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...NAVY);
  const initial = companyName.trim().charAt(0).toUpperCase() || 'I';
  doc.text(initial, margin + 22, 62, { align: 'center' });

  // Company name & contact
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(companyName, margin + 60, 52);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  if (companyEmail) doc.text(companyEmail, margin + 60, 68);
  if (companyAddress) {
    const addrLines = doc.splitTextToSize(companyAddress, 220);
    doc.text(addrLines, margin + 60, 80);
  }

  // INVOICE label (right side)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(255, 255, 255);
  doc.text('INVOICE', pageWidth - margin, 56, { align: 'right' });
  doc.setFont('courier', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(203, 213, 225);
  doc.text(invoice.invoice_number, pageWidth - margin, 76, { align: 'right' });

  // ===== Status pill =====
  const today = new Date().toISOString().split('T')[0];
  let status = invoice.status;
  if (status !== 'paid' && invoice.due_date < today) status = 'overdue' as any;
  const statusColors: Record<string, [number, number, number]> = {
    paid: [16, 185, 129],
    sent: [59, 130, 246],
    draft: [148, 163, 184],
    overdue: [239, 68, 68]
  };
  const pillColor = statusColors[status] || statusColors.draft;
  doc.setFillColor(...pillColor);
  doc.roundedRect(pageWidth - margin - 70, 86, 70, 18, 9, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(status.toUpperCase(), pageWidth - margin - 35, 98, { align: 'center' });

  // ===== Bill-to / Dates block =====
  const blockY = 150;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...MUTED);
  doc.text('BILL TO', margin, blockY);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...TEXT);
  doc.text(invoice.clients?.name || 'Client', margin, blockY + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);
  let billY = blockY + 30;
  if (invoice.clients?.company) {
    doc.text(invoice.clients.company, margin, billY);
    billY += 13;
  }
  if (invoice.clients?.email) {
    doc.text(invoice.clients.email, margin, billY);
    billY += 13;
  }
  if (invoice.clients?.address) {
    const addrLines = doc.splitTextToSize(invoice.clients.address, 220);
    doc.text(addrLines, margin, billY);
  }

  // Dates (right)
  const dateX = pageWidth - margin;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...MUTED);
  doc.text('ISSUE DATE', dateX, blockY, { align: 'right' });
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...TEXT);
  doc.text(invoice.issue_date, dateX, blockY + 14, { align: 'right' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...MUTED);
  doc.text('DUE DATE', dateX, blockY + 36, { align: 'right' });
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...TEXT);
  doc.text(invoice.due_date, dateX, blockY + 50, { align: 'right' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...MUTED);
  doc.text('AMOUNT DUE', dateX, blockY + 72, { align: 'right' });
  doc.setFont('courier', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...NAVY);
  doc.text(`$${Number(invoice.total).toFixed(2)}`, dateX, blockY + 92, { align: 'right' });

  // ===== Line items table =====
  const items = invoice.line_items || [];
  autoTable(doc, {
    startY: blockY + 130,
    head: [['Description', 'Qty', 'Unit Price', 'Amount']],
    body: items.map((item) => [
      item.description || '—',
      String(item.quantity),
      `$${Number(item.price).toFixed(2)}`,
      `$${(Number(item.quantity) * Number(item.price)).toFixed(2)}`
    ]),
    margin: { left: margin, right: margin },
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontSize: 9,
      fontStyle: 'bold',
      cellPadding: 8,
      halign: 'left'
    },
    bodyStyles: {
      fontSize: 10,
      cellPadding: 10,
      textColor: TEXT,
      lineColor: [226, 232, 240],
      lineWidth: 0.5
    },
    alternateRowStyles: { fillColor: LIGHT_BG },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { halign: 'right', cellWidth: 50 },
      2: { halign: 'right', cellWidth: 80, font: 'courier' },
      3: { halign: 'right', cellWidth: 90, font: 'courier', fontStyle: 'bold' }
    }
  });

  // ===== Totals block =====
  const finalY = (doc as any).lastAutoTable.finalY || blockY + 130;
  const totalsX = pageWidth - margin - 200;
  const totalsW = 200;
  let ty = finalY + 20;

  const drawTotalRow = (label: string, value: string, bold = false) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...MUTED);
    doc.text(label, totalsX, ty);
    doc.setFont('courier', bold ? 'bold' : 'normal');
    doc.setTextColor(...TEXT);
    doc.text(value, totalsX + totalsW, ty, { align: 'right' });
    ty += 18;
  };

  drawTotalRow('Subtotal', `$${Number(invoice.subtotal).toFixed(2)}`);
  if (Number(invoice.tax_rate) > 0) {
    drawTotalRow(`Tax (${invoice.tax_rate}%)`, `$${Number(invoice.tax_amount).toFixed(2)}`);
  }

  // Divider
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(1);
  doc.line(totalsX, ty - 4, totalsX + totalsW, ty - 4);
  ty += 8;

  // Total (highlighted)
  doc.setFillColor(...NAVY);
  doc.roundedRect(totalsX - 8, ty - 14, totalsW + 8, 28, 4, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text('TOTAL', totalsX, ty + 4);
  doc.setFont('courier', 'bold');
  doc.setFontSize(14);
  doc.text(`$${Number(invoice.total).toFixed(2)}`, totalsX + totalsW, ty + 4, { align: 'right' });
  ty += 36;

  // ===== Notes / Payment terms =====
  if (invoice.notes) {
    ty += 16;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text('NOTES & PAYMENT TERMS', margin, ty);
    ty += 14;

    doc.setFillColor(...LIGHT_BG);
    const notesLines = doc.splitTextToSize(invoice.notes, pageWidth - margin * 2 - 24);
    const notesHeight = notesLines.length * 13 + 20;
    doc.roundedRect(margin, ty - 4, pageWidth - margin * 2, notesHeight, 6, 6, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...TEXT);
    doc.text(notesLines, margin + 12, ty + 12);
  }

  // ===== Footer =====
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, pageHeight - 60, pageWidth - margin, pageHeight - 60);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(
    invoice.status === 'paid'
      ? 'Thank you — this invoice has been paid in full.'
      : 'Thank you for your business. Please pay by the due date above.',
    margin,
    pageHeight - 40
  );

  doc.setFontSize(8);
  doc.text('Generated by Invoicely', pageWidth - margin, pageHeight - 40, { align: 'right' });

  // Save
  const safeName = (invoice.clients?.name || 'invoice').replace(/[^a-z0-9]/gi, '_');
  doc.save(`${invoice.invoice_number}_${safeName}.pdf`);
}
