/** The view, search words and page from the address, kept to sensible values. */
export function listQuery<V extends string>(params: Record<string, string | string[] | undefined>, views: readonly V[]) {
  const one = (name: string) => (typeof params[name] === 'string' ? (params[name] as string) : '');
  const view = views.find((v) => v === one('view')) ?? views[0];
  const q = one('q').trim().slice(0, 80);
  const page = Math.min(Math.max(Number.parseInt(one('page'), 10) || 1, 1), 10_000);
  return { view, q, page };
}

export const PAGE_SIZE = 30;
