import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { today } from '@/lib/money';
import { PAYMENT_METHOD_LABELS } from '@/lib/request-status';
import { csvCell, lastMonths } from '@/lib/reports';

/** Every payment row of the period, cancelled ones included and marked, as a spreadsheet file. */
export async function GET(request: Request) {
  await requireStaff('reports.view');
  const asked = Number(new URL(request.url).searchParams.get('months'));
  const months = lastMonths([3, 6, 12].includes(asked) ? asked : 6);
  const rows = await db.payment.findMany({
    where: { paidOn: { gte: new Date(`${months[0].key}-01T00:00:00Z`) } },
    orderBy: [{ paidOn: 'asc' }, { createdAt: 'asc' }],
    include: { booking: { select: { reference: true, fullName: true, packageTitle: true } }, recordedBy: { select: { name: true } } },
  });
  const header = ['Receipt', 'Date', 'Type', 'Currency', 'Amount', 'Method', 'Transaction', 'Booking', 'Customer', 'Trip', 'Recorded by', 'Cancelled because'];
  const lines = rows.map((p) =>
    [
      p.reference,
      p.paidOn.toISOString().slice(0, 10),
      p.kind === 'REFUND' ? 'Refund' : 'Payment',
      p.currency,
      p.amount.toFixed(2),
      PAYMENT_METHOD_LABELS[p.method],
      p.externalRef ?? '',
      p.booking.reference,
      p.booking.fullName,
      p.booking.packageTitle,
      p.recordedBy?.name ?? '',
      p.voidedAt ? (p.voidReason ?? 'Cancelled') : '',
    ].map(csvCell).join(','),
  );
  // The byte order mark tells Excel the file is UTF-8.
  const body = `﻿${[header.map(csvCell).join(','), ...lines].join('\r\n')}\r\n`;
  return new Response(body, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="payments-${today()}.csv"`,
      'cache-control': 'no-store',
    },
  });
}
