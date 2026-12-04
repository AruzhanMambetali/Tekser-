import { useCallback, useEffect, useState } from 'react';

export type L10n = { ru: string; en: string };
export type State = 'not_submitted' | 'checking' | 'build_error' | 'timeout' | 'awaiting' | 'graded';
export type User = { id: string; name: string; role: 'student' | 'teacher' | 'admin'; groupId: string | null; email: string; group?: any };
export type Group = { id: string; name: string; streamId: string };
export type Course = { id: string; code: string; color: string; title: L10n; teacherId: string; groupIds: string[]; teacher?: User };
export type Block = { id: string; courseId: string; order: number; kind: 'm1' | 'm2' | 'final' };
export type Limits = { timeSec: number; memMb: number; cpu: number; network: boolean };
export type Summary = {
  id: string; attempt: number; createdAt: string; status: string; stage: string; state: State;
  testsPassed: number | null; testsTotal: number | null; timeSec: number | null; memMb: number | null; score: number | null;
};
export type Assignment = {
  id: string; courseId: string; blockId: string; type: 'lab' | 'project' | 'quiz'; title: L10n; description: L10n; deadline: string;
  env: { image: string; build: string; run: string; test: string; port?: number }; limits: Limits; maxAttempts: number;
  testNames: string[]; groupIds: string[]; format: string; course: Course; block: Block; groups: Group[];
};
export type Meta = { me: User; courses: Course[]; groups: Group[]; blocks: Block[]; streams: { id: string; name: L10n }[] };

export const session = {
  get: (): User | null => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } },
  set: (u: User | null) => (u ? localStorage.setItem('user', JSON.stringify(u)) : localStorage.removeItem('user')),
};

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const u = session.get();
  const headers: Record<string, string> = { ...(init.headers as any) };
  if (u) headers['x-user-id'] = u.id;
  if (init.body && !(init.body instanceof FormData)) headers['content-type'] = 'application/json';
  const res = await fetch('/api' + path, { ...init, headers });
  if (res.status === 401) { session.set(null); location.href = '/login'; }
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text();
  if (!res.ok) throw new Error((data as any)?.error || res.statusText);
  return data as T;
}

/** Fetch helper with optional polling (used for live check progress). */
export function useApi<T = any>(path: string | null, pollMs?: (d: T | null) => number | false) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    if (!path) return Promise.resolve();
    return api<T>(path).then((d) => { setData(d); setError(null); }).catch((e) => setError(e.message));
  }, [path]);
  useEffect(() => { setData(null); load(); }, [load]);
  useEffect(() => {
    const ms = pollMs?.(data);
    if (!ms) return;
    const h = setTimeout(load, ms);
    return () => clearTimeout(h);
  }, [data, load]); // eslint-disable-line
  return { data, error, reload: load, setData };
}
