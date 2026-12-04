import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import type { Course, State, Summary } from '../api';

export const STATE_COLOR: Record<State, string> = {
  not_submitted: 'gray', checking: 'blue', build_error: 'red', timeout: 'red', awaiting: 'amber', graded: 'green',
};

export function StatePill({ state, latest, deadline }: { state: State; latest?: Summary | null; deadline?: string }) {
  const { t } = useI18n();
  if (state === 'not_submitted' && deadline && new Date(deadline) < new Date()) return <span className="pill red">{t('s_overdue')}</span>;
  let label = t('s_' + state);
  if (state === 'awaiting' && latest?.testsTotal) label = `${latest.testsPassed} / ${latest.testsTotal} ${t('tests')}`;
  if (state === 'graded' && latest?.score != null) label = `${t('s_graded')} · ${latest.score}`;
  const color = state === 'awaiting' && latest?.testsPassed === latest?.testsTotal ? 'blue' : STATE_COLOR[state];
  return <span className={`pill ${color}`}>{label}</span>;
}

export function Kpi({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="card kpi">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {hint && <div className="kpi-hint">{hint}</div>}
    </div>
  );
}

export function CourseTag({ course }: { course: Course }) {
  const { tr } = useI18n();
  return <span className="tag"><span className="dot" style={{ background: course.color }} />{tr(course.title)}</span>;
}

export const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
export const Avatar = ({ name, sm }: { name: string; sm?: boolean }) => <div className={`avatar ${sm ? 'sm' : ''}`}>{initials(name)}</div>;

export function useFmt() {
  const { lang, t } = useI18n();
  const loc = lang === 'ru' ? 'ru-RU' : 'en-GB';
  return {
    date: (s: string) => new Date(s).toLocaleDateString(loc, { day: 'numeric', month: 'short' }),
    dateTime: (s: string) => new Date(s).toLocaleString(loc, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    time: (s: string) => new Date(s).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }),
    weekday: () => new Date().toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }),
    left: (s: string) => {
      const h = (new Date(s).getTime() - Date.now()) / 36e5;
      if (h < 0) return null;
      if (h < 24) return t('hoursLeft', { n: Math.max(1, Math.round(h)) });
      const days = Math.round(h / 24);
      return days === 1 ? t('tomorrow') : t('daysLeft', { n: days });
    },
  };
}

export const Chevron = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m9 18 6-6-6-6" /></svg>
);
export const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
);

export function Chips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; count?: number }[] }) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={o.value} className={`chip ${value === o.value ? 'on' : ''}`} onClick={() => onChange(o.value)}>
          {o.label}{o.count != null && <span style={{ opacity: 0.7 }}>· {o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[] }) {
  return (
    <div className="seg">
      {options.map((o) => <button key={o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  );
}

export const Loading = () => { const { t } = useI18n(); return <div className="empty">{t('loading')}</div>; };
export const ErrorBox = ({ msg }: { msg: string }) => <div className="error">{msg}</div>;
