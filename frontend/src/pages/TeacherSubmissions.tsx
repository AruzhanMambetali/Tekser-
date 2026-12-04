import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApi, type Assignment, type State, type Summary, type User } from '../api';
import { useI18n } from '../i18n';
import { useMeta, useScope } from '../components/Layout';
import { Avatar, Chevron, Chips, ErrorBox, Kpi, Loading, SearchIcon, Seg, StatePill, useFmt } from '../components/ui';

type Row = { student: User & { group: string }; latest: Summary | null; attempts: number; state: State };
type Data = { assignment: Assignment; stats: { students: number; submitted: number; awaiting: number; errors: number; avgTests: number | null }; rows: Row[] };
type F = 'all' | 'awaiting' | 'errors' | 'none' | 'graded';

export default function TeacherSubmissions() {
  const { id } = useParams();
  const { t, tr } = useI18n();
  const f = useFmt();
  const nav = useNavigate();
  const meta = useMeta();
  const { group, setGroup } = useScope();
  const { data, error } = useApi<Data>(`/assignments/${id}/submissions${group ? `?groupId=${group}` : ''}`);
  const [filter, setFilter] = useState<F>('all');
  const [q, setQ] = useState('');
  if (error) return <ErrorBox msg={error} />;
  if (!data) return <Loading />;
  const a = data.assignment;
  const match = (r: Row, fl: F) =>
    fl === 'all' || (fl === 'awaiting' && r.state === 'awaiting') || (fl === 'errors' && (r.state === 'build_error' || r.state === 'timeout'))
    || (fl === 'none' && r.state === 'not_submitted') || (fl === 'graded' && r.state === 'graded');
  const rows = data.rows.filter((r) => match(r, filter) && r.student.name.toLowerCase().includes(q.toLowerCase()));
  const count = (fl: F) => data.rows.filter((r) => match(r, fl)).length;
  const groups = meta.groups.filter((g) => a.groupIds.includes(g.id));
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  return (
    <>
      <div className="crumbs"><Link to="/t">{t('home')}</Link> / <span>{tr(a.course.title)}</span> / <span>{t(a.block.kind)}</span></div>
      <div className="page-head">
        <div>
          <h1>{tr(a.title)}</h1>
          <div className="sub">{t('deadline')}: {f.dateTime(a.deadline)} · {a.testNames.length} {t('tests')} · {t('limitsShort')} {a.limits.timeSec} {t('sec')} / {a.limits.memMb} {t('mb')}</div>
        </div>
        <a className="btn" href={`/api/assignments/${a.id}/export.csv${group ? `?groupId=${group}` : ''}`} onClick={(e) => {
          e.preventDefault();
          fetch(e.currentTarget.href, { headers: { 'x-user-id': user.id } }).then((r) => r.blob()).then((b) => {
            const u = URL.createObjectURL(b); const l = document.createElement('a'); l.href = u; l.download = `${a.id}-grades.csv`; l.click();
          });
        }}>⇩ {t('export')}</a>
      </div>

      <div className="row" style={{ marginBottom: 16 }}>
        <Seg value={groups.some((g) => g.id === group) ? group : ''} onChange={setGroup}
          options={[{ value: '', label: t('allGroups') }, ...groups.map((g) => ({ value: g.id, label: g.name }))]} />
      </div>

      <div className="kpis">
        <Kpi label={t('submitted')} value={`${data.stats.submitted} / ${data.stats.students}`} hint={`${data.stats.students - data.stats.submitted} ${t('notYet')}`} />
        <Kpi label={t('tAwaiting')} value={data.stats.awaiting} />
        <Kpi label={t('tAvg')} value={data.stats.avgTests != null ? `${Math.round(data.stats.avgTests * a.testNames.length * 10) / 10} / ${a.testNames.length}` : '—'} hint={t('avgTestsByLast')} />
        <Kpi label={t('tErrors')} value={data.stats.errors} />
      </div>

      <div className="row" style={{ marginBottom: 16 }}>
        <Chips value={filter} onChange={setFilter} options={[
          { value: 'all', label: t('allStudents'), count: count('all') },
          { value: 'awaiting', label: t('tAwaiting'), count: count('awaiting') },
          { value: 'errors', label: t('withErrors'), count: count('errors') },
          { value: 'none', label: t('notSubmitted'), count: count('none') },
          { value: 'graded', label: t('fGraded'), count: count('graded') },
        ]} />
        <span className="spacer" />
        <div className="search"><SearchIcon /><input className="input" placeholder={t('searchStudent')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>

      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>{t('studentCol')}</th><th>{t('group')}</th><th>{t('attemptCol')}</th><th>{t('status')}</th><th>{t('testsCap')}</th><th>{t('timeCol')}</th><th>{t('memCol')}</th><th>{t('scoreCol')}</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.student.id} className={r.latest ? 'click' : ''} onClick={() => r.latest && nav(`/t/submission/${r.latest.id}`)}>
                <td><div className="row" style={{ flexWrap: 'nowrap' }}><Avatar sm name={r.student.name} />{r.student.name}</div></td>
                <td className="muted">{r.student.group}</td>
                <td>{r.latest ? `#${r.latest.attempt} · ${f.date(r.latest.createdAt)}` : '—'}</td>
                <td><StatePill state={r.state} latest={null}deadline={a.deadline} /></td>
                <td>{r.latest?.testsTotal && r.state !== 'build_error' ? `${r.latest.testsPassed} / ${r.latest.testsTotal}` : '—'}</td>
                <td>{r.latest?.timeSec != null ? `${r.latest.timeSec} ${t('sec')}` : '—'}</td>
                <td>{r.latest?.memMb != null ? `${r.latest.memMb} ${t('mb')}` : '—'}</td>
                <td style={{ fontWeight: 600 }}>{r.latest?.score ?? '—'}</td>
                <td className="chev">{r.latest && <Chevron />}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={9} className="empty">{t('noItems')}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
