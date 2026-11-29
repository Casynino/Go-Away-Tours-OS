import 'server-only';
import type { EmailStatus } from '@prisma/client';
import { db } from './db';
import type { Permission } from './permissions';
import { getSettings, type Settings } from './settings';
import { PERSON_NAME } from './validation';

// What happens after a visitor sends a form: staff get a notification row and an email alert, and the
// visitor gets a confirmation email. Nothing here is allowed to fail the visitor's request.
//
//   after(() => notifyNewEnquiry(enquiry));
//
// Email goes through the Resend HTTP API when RESEND_API_KEY and EMAIL_FROM are set. Without them the email
// is recorded in EmailLog as SKIPPED, so the team can see what would have been sent.

export type EnquiryKind = 'contact' | 'tripPlan' | 'bookingRequest' | 'quoteRequest';

export type NewEnquiry = {
  kind: EnquiryKind;
  /** Database id of the Inquiry or Booking row. */
  id: string;
  reference: string;
  /** Language the visitor used, for their confirmation email. */
  locale: string;
  fullName: string;
  email: string;
  /** Trip the request is about, when there is one. */
  packageTitle?: string | null;
  /** Everything the visitor entered, as label and value, in English, for the staff alert only. */
  details: ReadonlyArray<readonly [label: string, value: string]>;
};

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Short name of the template, kept in EmailLog. */
  template: string;
  replyTo?: string;
};

const RESEND_URL = 'https://api.resend.com/emails';
const SEND_TIMEOUT_MS = 8000;

/** Email subjects are single lines; this also keeps them a sensible length. */
function oneLine(value: string, max = 160): string {
  return value.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, max);
}

async function logEmail(input: SendEmailInput, status: EmailStatus, error?: string) {
  try {
    await db.emailLog.create({
      data: { toEmail: input.to, template: input.template, subject: oneLine(input.subject), status, error: error?.slice(0, 500) ?? null },
    });
  } catch (logError) {
    console.error('Email log failed:', logError instanceof Error ? logError.message : 'unknown error');
  }
}

/**
 * Sends one email and always records the outcome in EmailLog. Never throws.
 * Returns SENT, SKIPPED (email is not set up) or FAILED.
 */
export async function sendEmail(input: SendEmailInput): Promise<EmailStatus> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    await logEmail(input, 'SKIPPED', 'Email sending is not set up (RESEND_API_KEY and EMAIL_FROM).');
    return 'SKIPPED';
  }

  try {
    const response = await fetch(RESEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: oneLine(input.subject),
        html: input.html,
        text: input.text,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      cache: 'no-store',
    });
    if (!response.ok) {
      const detail = (await response.text().catch(() => '')).slice(0, 300);
      await logEmail(input, 'FAILED', `Resend answered ${response.status}. ${detail}`);
      return 'FAILED';
    }
    await logEmail(input, 'SENT');
    return 'SENT';
  } catch (error) {
    await logEmail(input, 'FAILED', error instanceof Error ? error.message : 'Unknown error');
    return 'FAILED';
  }
}

// ---------------------------------------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------------------------------------

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

type CustomerCopy = {
  subject: Record<EnquiryKind, string>;
  greeting: string;
  greetingPlain: string;
  intro: Record<EnquiryKind, string>;
  tripLabel: string;
  referenceLabel: string;
  referenceHint: string;
  next: string;
  notConfirmed: string;
  signoff: string;
  footer: string;
};

// {ref} and {name} are filled in below. Kept short on purpose: the visitor's own free text is never echoed
// back, so the form cannot be used to send someone else arbitrary content.
const CUSTOMER_COPY: Record<'en' | 'fr' | 'de' | 'es', CustomerCopy> = {
  en: {
    subject: {
      contact: 'We have your message ({ref})',
      tripPlan: 'We have your trip plan ({ref})',
      bookingRequest: 'We have your booking request ({ref})',
      quoteRequest: 'We have your quote request ({ref})',
    },
    greeting: 'Hello {name},',
    greetingPlain: 'Hello,',
    intro: {
      contact: 'Thank you for writing to us. Your message has reached our office in Moshi.',
      tripPlan: 'Thank you for telling us about the trip you have in mind. Your plan has reached our office in Moshi.',
      bookingRequest: 'Thank you for your booking request. It has reached our office in Moshi.',
      quoteRequest: 'Thank you for asking for a price. Your request has reached our office in Moshi.',
    },
    tripLabel: 'Trip',
    referenceLabel: 'Your reference',
    referenceHint: 'Please quote it if you call or write to us.',
    next: 'One of our team will read it and reply to this email address.',
    notConfirmed: 'This is a request only. Nothing is booked, and no payment is due, until we confirm the details with you in writing.',
    signoff: 'Karibu Tanzania,',
    footer: 'You are receiving this because this address was entered on our website. If that was not you, you can ignore this email.',
  },
  fr: {
    subject: {
      contact: 'Nous avons bien reçu votre message ({ref})',
      tripPlan: 'Nous avons bien reçu votre projet de voyage ({ref})',
      bookingRequest: 'Nous avons bien reçu votre demande de réservation ({ref})',
      quoteRequest: 'Nous avons bien reçu votre demande de devis ({ref})',
    },
    greeting: 'Bonjour {name},',
    greetingPlain: 'Bonjour,',
    intro: {
      contact: 'Merci de nous avoir écrit. Votre message est bien arrivé à notre bureau de Moshi.',
      tripPlan: 'Merci de nous avoir décrit le voyage que vous imaginez. Votre projet est bien arrivé à notre bureau de Moshi.',
      bookingRequest: 'Merci pour votre demande de réservation. Elle est bien arrivée à notre bureau de Moshi.',
      quoteRequest: 'Merci pour votre demande de prix. Elle est bien arrivée à notre bureau de Moshi.',
    },
    tripLabel: 'Voyage',
    referenceLabel: 'Votre référence',
    referenceHint: 'Merci de la mentionner si vous nous appelez ou nous écrivez.',
    next: 'Un membre de notre équipe va la lire et vous répondre à cette adresse e-mail.',
    notConfirmed: 'Il s’agit uniquement d’une demande. Rien n’est réservé et aucun paiement n’est dû tant que nous n’avons pas confirmé les détails avec vous par écrit.',
    signoff: 'Karibu Tanzania,',
    footer: 'Vous recevez cet e-mail parce que cette adresse a été saisie sur notre site. Si ce n’était pas vous, vous pouvez l’ignorer.',
  },
  de: {
    subject: {
      contact: 'Ihre Nachricht ist bei uns angekommen ({ref})',
      tripPlan: 'Ihr Reiseplan ist bei uns angekommen ({ref})',
      bookingRequest: 'Ihre Buchungsanfrage ist bei uns angekommen ({ref})',
      quoteRequest: 'Ihre Preisanfrage ist bei uns angekommen ({ref})',
    },
    greeting: 'Hallo {name},',
    greetingPlain: 'Hallo,',
    intro: {
      contact: 'vielen Dank für Ihre Nachricht. Sie ist in unserem Büro in Moshi angekommen.',
      tripPlan: 'vielen Dank, dass Sie uns von Ihrer Reiseidee erzählt haben. Ihr Plan ist in unserem Büro in Moshi angekommen.',
      bookingRequest: 'vielen Dank für Ihre Buchungsanfrage. Sie ist in unserem Büro in Moshi angekommen.',
      quoteRequest: 'vielen Dank für Ihre Preisanfrage. Sie ist in unserem Büro in Moshi angekommen.',
    },
    tripLabel: 'Reise',
    referenceLabel: 'Ihre Referenz',
    referenceHint: 'Bitte nennen Sie sie, wenn Sie uns anrufen oder schreiben.',
    next: 'Jemand aus unserem Team liest sie und antwortet Ihnen an diese E-Mail-Adresse.',
    notConfirmed: 'Dies ist nur eine Anfrage. Es ist nichts gebucht und keine Zahlung fällig, bis wir die Einzelheiten schriftlich mit Ihnen bestätigt haben.',
    signoff: 'Karibu Tanzania,',
    footer: 'Sie erhalten diese E-Mail, weil diese Adresse auf unserer Website eingegeben wurde. Falls das nicht Sie waren, können Sie sie ignorieren.',
  },
  es: {
    subject: {
      contact: 'Hemos recibido su mensaje ({ref})',
      tripPlan: 'Hemos recibido su plan de viaje ({ref})',
      bookingRequest: 'Hemos recibido su solicitud de reserva ({ref})',
      quoteRequest: 'Hemos recibido su solicitud de presupuesto ({ref})',
    },
    greeting: 'Hola, {name}:',
    greetingPlain: 'Hola:',
    intro: {
      contact: 'Gracias por escribirnos. Su mensaje ha llegado a nuestra oficina en Moshi.',
      tripPlan: 'Gracias por contarnos el viaje que tiene en mente. Su plan ha llegado a nuestra oficina en Moshi.',
      bookingRequest: 'Gracias por su solicitud de reserva. Ha llegado a nuestra oficina en Moshi.',
      quoteRequest: 'Gracias por pedirnos precio. Su solicitud ha llegado a nuestra oficina en Moshi.',
    },
    tripLabel: 'Viaje',
    referenceLabel: 'Su referencia',
    referenceHint: 'Indíquela si nos llama o nos escribe.',
    next: 'Una persona de nuestro equipo la leerá y le responderá a esta dirección de correo.',
    notConfirmed: 'Esto es solo una solicitud. No hay nada reservado ni ningún pago pendiente hasta que confirmemos los detalles con usted por escrito.',
    signoff: 'Karibu Tanzania,',
    footer: 'Recibe este correo porque esta dirección se introdujo en nuestra web. Si no fue usted, puede ignorarlo.',
  },
};

function copyFor(locale: string): CustomerCopy {
  return locale === 'fr' || locale === 'de' || locale === 'es' ? CUSTOMER_COPY[locale] : CUSTOMER_COPY.en;
}

// Brand colours, written out because email clients do not read the site's stylesheet.
const TEAL = '#01595a';
const INK = '#0d1f1f';
const PAPER = '#fbf7f0';
const SAND = '#f3eadb';
const SUN = '#e8a23c';
const FONT = "Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

/** The shared frame: a teal masthead, a paper body and a quiet footer. `body` is trusted HTML built here. */
function layout(args: { lang: string; title: string; companyName: string; body: string; footer: string }): string {
  const name = escapeHtml(args.companyName);
  return `<!doctype html>
<html lang="${escapeHtml(args.lang)}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(args.title)}</title></head>
<body style="margin:0;padding:0;background:${SAND};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${SAND};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${PAPER};">
<tr><td style="background:${TEAL};padding:22px 28px;border-bottom:3px solid ${SUN};font-family:${FONT};font-size:20px;line-height:1.3;color:#ffffff;">${name}</td></tr>
<tr><td style="padding:28px;font-family:${SANS};font-size:16px;line-height:1.6;color:${INK};">${args.body}</td></tr>
<tr><td style="padding:18px 28px 24px;border-top:1px solid #e4d8c4;font-family:${SANS};font-size:13px;line-height:1.5;color:#5b6b6a;">${args.footer}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function referenceBlock(label: string, reference: string, hint?: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0;">
<tr><td style="background:${SAND};border-left:4px solid ${TEAL};padding:14px 18px;font-family:${SANS};">
<div style="font-size:13px;color:#5b6b6a;">${escapeHtml(label)}</div>
<div style="font-family:'Courier New',Courier,monospace;font-size:22px;letter-spacing:1px;color:${INK};padding-top:2px;">${escapeHtml(reference)}</div>
${hint ? `<div style="font-size:13px;color:#5b6b6a;padding-top:6px;">${escapeHtml(hint)}</div>` : ''}
</td></tr>
</table>`;
}

function companyLines(settings: Settings): string[] {
  const { phone, email, address } = settings.company;
  return [address, phone, email].filter((line) => line !== '');
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

/** The confirmation the visitor receives, in their language. */
export function customerEmail(enquiry: NewEnquiry, settings: Settings): Omit<SendEmailInput, 'to'> {
  const copy = copyFor(enquiry.locale);
  const companyName = settings.company.name;
  // The address is not verified, so the name is the one piece of visitor text in this email. It is used
  // only when it is a short plain name; anything else gets the greeting without a name.
  const firstName = enquiry.fullName.trim().split(/\s+/)[0] ?? '';
  const safeName = firstName.length <= 40 && !firstName.includes('.') && PERSON_NAME.test(firstName) ? firstName : '';
  const subject = fill(copy.subject[enquiry.kind], { ref: enquiry.reference });
  const greeting = safeName ? fill(copy.greeting, { name: safeName }) : copy.greetingPlain;
  const lines = companyLines(settings);

  const trip = enquiry.packageTitle
    ? `<p style="margin:0 0 14px;"><strong>${escapeHtml(copy.tripLabel)}:</strong> ${escapeHtml(enquiry.packageTitle)}</p>`
    : '';

  const body = `<p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
<p style="margin:0 0 14px;">${escapeHtml(copy.intro[enquiry.kind])}</p>
${trip}
${referenceBlock(copy.referenceLabel, enquiry.reference, copy.referenceHint)}
<p style="margin:0 0 14px;">${escapeHtml(copy.next)}</p>
<p style="margin:0 0 22px;">${escapeHtml(copy.notConfirmed)}</p>
<p style="margin:0;">${escapeHtml(copy.signoff)}<br>${escapeHtml(companyName)}</p>`;

  const footer = `${lines.map(escapeHtml).join('<br>')}${lines.length ? '<br><br>' : ''}${escapeHtml(copy.footer)}`;

  const text = [
    greeting,
    '',
    copy.intro[enquiry.kind],
    ...(enquiry.packageTitle ? ['', `${copy.tripLabel}: ${enquiry.packageTitle}`] : []),
    '',
    `${copy.referenceLabel}: ${enquiry.reference}`,
    copy.referenceHint,
    '',
    copy.next,
    copy.notConfirmed,
    '',
    copy.signoff,
    companyName,
    ...(lines.length ? ['', ...lines] : []),
    '',
    copy.footer,
  ].join('\n');

  return {
    subject,
    html: layout({ lang: enquiry.locale, title: subject, companyName, body, footer }),
    text,
    template: `enquiry.${enquiry.kind}.customer`,
    // Answers about a trip go to the booking address, other answers to the general one.
    replyTo: (enquiry.kind === 'contact' ? '' : settings.company.bookingEmail) || settings.company.email || undefined,
  };
}

const STAFF_TITLES: Record<EnquiryKind, string> = {
  contact: 'New message from the website',
  tripPlan: 'New custom trip plan',
  bookingRequest: 'New booking request',
  quoteRequest: 'New quote request',
};

/** The alert staff receive. English, with everything the visitor entered, escaped. */
export function staffEmail(enquiry: NewEnquiry, settings: Settings): Omit<SendEmailInput, 'to'> {
  const title = STAFF_TITLES[enquiry.kind];
  const subject = `${title} ${enquiry.reference}`;
  const rows: Array<readonly [string, string]> = [
    ['Reference', enquiry.reference],
    ['Name', enquiry.fullName],
    ['Email', enquiry.email],
    ...(enquiry.packageTitle ? ([['Trip', enquiry.packageTitle]] as const) : []),
    ...enquiry.details,
    ['Language used', enquiry.locale],
  ];

  const table = rows
    .map(
      ([label, value]) =>
        `<tr><td valign="top" style="padding:7px 14px 7px 0;font-size:14px;color:#5b6b6a;white-space:nowrap;">${escapeHtml(label)}</td><td valign="top" style="padding:7px 0;font-size:15px;color:${INK};">${escapeHtml(value).replace(/\n/g, '<br>')}</td></tr>`,
    )
    .join('\n');

  const body = `<p style="margin:0 0 6px;font-family:${FONT};font-size:22px;line-height:1.25;">${escapeHtml(title)}</p>
<p style="margin:0 0 18px;font-size:14px;color:#5b6b6a;">Status: new. Nothing has been confirmed to the customer.</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-top:1px solid #e4d8c4;">
${table}
</table>
<p style="margin:20px 0 0;font-size:14px;color:#5b6b6a;">Reply to this email to answer the customer directly, and record the conversation in the admin area.</p>`;

  const text = [title, '', ...rows.map(([label, value]) => `${label}: ${value}`), '', 'Status: new. Nothing has been confirmed to the customer.'].join(
    '\n',
  );

  return {
    subject,
    html: layout({ lang: 'en', title: subject, companyName: settings.company.name, body, footer: 'Sent by the website to the booking, company and notification addresses in Settings.' }),
    text,
    template: `enquiry.${enquiry.kind}.staff`,
    replyTo: enquiry.email,
  };
}

// ---------------------------------------------------------------------------------------------------------
// Quotation, sent by staff to a customer. What staff wrote is shown as they wrote it, escaped.
// ---------------------------------------------------------------------------------------------------------

const QUOTE_COPY = {
  en: { subject: 'Your quotation ({ref})', intro: 'Here is the price for your trip.', price: 'Total price', validUntil: 'Valid until', reply: 'Reply to this email to accept it or to ask us anything.', notConfirmed: 'Nothing is booked until we confirm it with you in writing.' },
  fr: { subject: 'Votre devis ({ref})', intro: 'Voici le prix de votre voyage.', price: 'Prix total', validUntil: 'Valable jusqu’au', reply: 'Répondez à cet e-mail pour l’accepter ou pour nous poser vos questions.', notConfirmed: 'Rien n’est réservé tant que nous ne l’avons pas confirmé avec vous par écrit.' },
  de: { subject: 'Ihr Angebot ({ref})', intro: 'Hier ist der Preis für Ihre Reise.', price: 'Gesamtpreis', validUntil: 'Gültig bis', reply: 'Antworten Sie auf diese E-Mail, um anzunehmen oder Fragen zu stellen.', notConfirmed: 'Gebucht ist erst, wenn wir es Ihnen schriftlich bestätigt haben.' },
  es: { subject: 'Su presupuesto ({ref})', intro: 'Este es el precio de su viaje.', price: 'Precio total', validUntil: 'Válido hasta', reply: 'Responda a este correo para aceptarlo o para preguntarnos lo que quiera.', notConfirmed: 'No hay nada reservado hasta que se lo confirmemos por escrito.' },
} as const;

export type QuotationMail = {
  locale: string;
  fullName: string;
  bookingReference: string;
  quotationReference: string;
  trip: string;
  /** Already formatted in the quotation's own currency. */
  price: string;
  validUntil: string | null;
  details: string | null;
};

export function quotationEmail(quote: QuotationMail, settings: Settings): Omit<SendEmailInput, 'to'> {
  const locale = quote.locale === 'fr' || quote.locale === 'de' || quote.locale === 'es' ? quote.locale : 'en';
  const words = QUOTE_COPY[locale];
  const base = copyFor(locale);
  const companyName = settings.company.name;
  const subject = fill(words.subject, { ref: quote.quotationReference });
  const greeting = fill(base.greeting, { name: quote.fullName.trim().split(/\s+/)[0] ?? '' });
  const rows: Array<readonly [string, string]> = [
    [base.tripLabel, quote.trip],
    [words.price, quote.price],
    ...(quote.validUntil ? ([[words.validUntil, quote.validUntil]] as const) : []),
  ];
  const paragraph = (value: string) => `<p style="margin:0 0 14px;">${escapeHtml(value).replace(/\n/g, '<br>')}</p>`;
  const body = [
    paragraph(greeting),
    paragraph(words.intro),
    ...rows.map(([label, value]) => `<p style="margin:0 0 6px;"><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</p>`),
    quote.details ? paragraph(quote.details) : '',
    referenceBlock(base.referenceLabel, quote.bookingReference),
    paragraph(words.reply),
    paragraph(words.notConfirmed),
    paragraph(`${base.signoff}\n${companyName}`),
  ].join('\n');
  const lines = companyLines(settings);
  const text = [greeting, '', words.intro, '', ...rows.map(([label, value]) => `${label}: ${value}`), ...(quote.details ? ['', quote.details] : []), '', `${base.referenceLabel}: ${quote.bookingReference}`, '', words.reply, words.notConfirmed, '', base.signoff, companyName, '', ...lines].join('\n');

  return {
    subject,
    html: layout({ lang: locale, title: subject, companyName, body, footer: lines.map(escapeHtml).join('<br>') }),
    text,
    template: 'quotation.customer',
    replyTo: settings.company.bookingEmail || settings.company.email || undefined,
  };
}

// ---------------------------------------------------------------------------------------------------------
// Notification
// ---------------------------------------------------------------------------------------------------------

const AUDIENCE: Record<EnquiryKind, Permission> = {
  contact: 'inquiries.manage',
  tripPlan: 'inquiries.manage',
  bookingRequest: 'bookings.manage',
  quoteRequest: 'bookings.manage',
};

/** Booking and trip requests go to the booking address, messages to the general one, plus anyone listed in Settings. */
export function staffRecipients(kind: EnquiryKind, settings: Settings): string[] {
  const { email, bookingEmail } = settings.company;
  const main = kind === 'contact' ? email : bookingEmail || email;
  return [...new Set([main, ...settings.site.notifyEmails].map((address) => address.toLowerCase()).filter(Boolean))];
}

export type NotifyResult = { notification: boolean; customerEmail: EmailStatus | null; staffEmails: EmailStatus[] };

/**
 * Tells the team about a new inquiry or booking request and confirms receipt to the visitor.
 * Never throws: a failure is logged and the visitor's request stands.
 * `settings` can be passed in by a caller that already has them (and by tests).
 */
export async function notifyNewEnquiry(enquiry: NewEnquiry, settings?: Settings): Promise<NotifyResult> {
  const result: NotifyResult = { notification: false, customerEmail: null, staffEmails: [] };
  const isBooking = enquiry.kind === 'bookingRequest' || enquiry.kind === 'quoteRequest';

  try {
    await db.notification.create({
      data: {
        // userId stays null: the row is for every staff member who holds the `audience` permission.
        audience: AUDIENCE[enquiry.kind],
        type: isBooking ? 'booking.new' : 'inquiry.new',
        title: oneLine(`${STAFF_TITLES[enquiry.kind]}: ${enquiry.fullName}`, 180),
        body: oneLine([enquiry.reference, enquiry.packageTitle].filter(Boolean).join(' · '), 240),
        href: isBooking ? `/admin/bookings/${enquiry.id}` : `/admin/inquiries/${enquiry.id}`,
      },
    });
    result.notification = true;
  } catch (error) {
    console.error('Staff notification failed:', error instanceof Error ? error.message : 'unknown error');
  }

  try {
    const site = settings ?? (await getSettings());
    const [customer, ...staff] = await Promise.all([
      sendEmail({ ...customerEmail(enquiry, site), to: enquiry.email }),
      ...staffRecipients(enquiry.kind, site).map((to) => sendEmail({ ...staffEmail(enquiry, site), to })),
    ]);
    result.customerEmail = customer ?? null;
    result.staffEmails = staff;
  } catch (error) {
    console.error('Enquiry emails failed:', error instanceof Error ? error.message : 'unknown error');
  }

  return result;
}
