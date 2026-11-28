// The three hidden fields every enquiry form carries: the visitor's language, the signed form token and a
// honeypot that people never see. The names must match HONEYPOT_FIELD and TOKEN_FIELD in src/lib/enquiries.ts
// (that file is server-only, so they are written out here).

type Props = { locale: string; token: string; trapLabel: string };

export function GuardFields({ locale, token, trapLabel }: Props) {
  return (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="form_token" value={token} />
      <div aria-hidden="true" className="absolute -left-[200vw] top-0 h-px w-px overflow-hidden">
        <label>
          {trapLabel}
          <input type="text" name="company_site" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
    </>
  );
}
