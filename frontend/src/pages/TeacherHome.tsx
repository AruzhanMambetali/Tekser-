import { useNavigate } from 'react-router-dom';
import { useApi, type Assignment, type Summary, type User, type L10n } from '../api';
import { useI18n } from '../i18n';
import { useMeta, useScope } from '../components/Layout';
import { ScopeBar } from '../components/ScopeBar';
import { Avatar, Chevron, ErrorBox, Kpi, Loading, StatePill, useFmt } from '../components/ui';

type Stats = { students: number; submitted: number; awaiting: number; errors: number; graded: number; avgTests: number | null };
type Row = Summary & { assignment: { id: string; title: L10n; courseId: string }; student: User & { group: string } };
type CourseCard = { id: string; students: number; assignments: number; active: number; awaiting: number; nextDeadline: { id: string; title: L10n; deadline: string } | null };
type Overview = { courses: CourseCard[]; assignments: (Assignment & { stats: Stats })[]; queue: Row[]; recent: Row[]; stats: { awaiting: number; checksWeek: number; errors: number; avgTests: number | null } };

export default function TeacherHome() {
  const { t, tr } = useI18n();
  const meta = useMeta();
  const f = useFmt();
  const nav = useNavigate();
  const { course, group, qs, setCourse } = useScope();
  const { data, error } = useApi<Overview>(`/teacher/overview?${qs}`);
  const sel = course && group ? `?course=${course}&group=${group}` : course ? `?course=${course}` : group ? `?group=${group}` : '';
  const first = meta.me.name.split(' ')[1] ?? meta.me.name;

  const courses = meta.courses.filter((c) => !course || c.id === course);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t(new Date().getHours() < 12 ? 'helloMorning' : new Date().getHours() < 18 ? 'hello' : 'helloEvening', { name: first })}</h1>
          <div className="sub">{f.weekday().replace(/^./, (c) => c.toUpperCase())}</div>
        </div>
        <button className="btn btn-primary" onClick={() => nav('/t/new' + sel)}>+ {t('newAssignment')}</button>
      </div>
      <ScopeBar />
      {error && <ErrorBox msg={error} />}
      {!data ? <Loading /> : (
        <>
          <div className="kpis">
            <Kpi label={t('tAwaiting')} value={data.stats.awaiting} hint={t('tAwaitingHint')} />
            <Kpi label={t('tChecks')} value={data.stats.checksWeek} />
            <Kpi label={t('tErrors')} value={data.stats.errors} hint={t('tErrorsHint')} />
            <Kpi label={t('tAvg')} value={data.stats.avgTests != null ? `${data.stats.avgTests} %` : '—'} hint={t('tAvgHint')} />
          </div>
          <div className="two-col">
            <div className="stack">
              {!course && (
                <section>
                  <div className="course-title"><h2>{t('courseOverview')}</h2></div>
                  <div className="course-tiles" style={{ marginBottom: 0 }}>
                    {data.courses.map((cc) => {
                      const c = meta.courses.find((x) => x.id === cc.id)!;
                      const groupNames = meta.groups.filter((g) => c.groupIds.includes(g.id)).map((g) => g.name).join(', ');
                      return (
                        <div key={c.id} className="card course-tile" style={{ ['--c' as any]: c.color }} onClick={() => setCourse(c.id)}>
                          <div>
                            <h3>{tr(c.title)}</h3>
                            <div className="faint" style={{ marginTop: 4 }}>{groupNames}</div>
                          </div>
                          <div className="tile-stats">
                            <div><b>{cc.students}</b><span>{t('studentsN')}</span></div>
                            <div><b>{cc.active}</b><span>{t('activeN')}</span></div>
                            <div><b style={{ color: cc.awaiting ? 'var(--amber)' : undefined }}>{cc.awaiting}</b><span>{t('awaitingN')}</span></div>
                          </div>
                          <div className="faint" style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                            {cc.nextDeadline ? <>{t('nextDl')}: <b style={{ color: 'var(--text)' }}>{tr(cc.nextDeadline.title)}</b> · {f.date(cc.nextDeadline.deadline)}</> : t('noDeadlines')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
              {course && courses.map((c) => {
                const items = data.assignments.filter((a) => a.courseId === c.id);
                if (!items.length) return null;
                const bl = meta.blocks.filter((b) => b.courseId === c.id).sort((a, b) => a.order - b.order);
                return (
                  <section key={c.id}>
                    <div className="course-title">
                      <span className="dot" style={{ background: c.color, width: 12, height: 12 }} />
                      <h2>{tr(c.title)}</h2>
                      <span className="spacer" />
                      <button className="link-btn" onClick={() => nav(`/t/gradebook?course=${c.id}${group ? `&group=${group}` : ''}`)}>{t('openGradebook')} →</button>
                    </div>
                    <div className="card table-wrap">
                      <table className="table">
                        <thead><tr><th>{t('assignment')}</th><th>{t('submitted')}</th><th>{t('tAwaiting')}</th><th>{t('deadline')}</th><th /></tr></thead>
                        {bl.map((b) => {
                          const list = items.filter((a) => a.blockId === b.id);
                          if (!list.length) return null;
                          return (
                            <tbody key={b.id}>
                              <tr><td colSpan={5} className="block-label" style={{ padding: '8px 16px' }}>{t(b.kind)}</td></tr>
                              {list.map((a) => (
                                <tr key={a.id} className="click" onClick={() => nav(`/t/assignment/${a.id}${group ? `?group=${group}` : ''}`)}>
                                  <td><div style={{ fontWeight: 500 }}>{tr(a.title)}</div><div className="faint">{a.groups.map((g) => g.name).join(', ')}</div></td>
                                  <td style={{ minWidth: 120, ['--c' as any]: c.color }}>
                                    <div style={{ marginBottom: 4 }}>{a.stats.submitted} / {a.stats.students}</div>
                                    <div className="progress"><div style={{ width: `${(a.stats.submitted / Math.max(1, a.stats.students)) * 100}%` }} /></div>
                                  </td>
                                  <td>{a.stats.awaiting ? <span className="pill amber">{a.stats.awaiting}</span> : a.stats.submitted ? <span className="pill green">✓</span> : <span className="faint">—</span>}
                                    {a.stats.errors > 0 && <span className="pill red" style={{ marginLeft: 6 }}>{a.stats.errors}</span>}</td>
                                  <td className="muted">{new Date(a.deadline) < new Date() ? <span className="faint">{f.date(a.deadline)} ✓</span> : f.date(a.deadline)}</td>
                                  <td className="chev"><Chevron /></td>
                                </tr>
                              ))}
                            </tbody>
                          );
                        })}
                      </table>
                    </div>
                  </section>
                );
              })}
            </div>

            <div className="stack">
              <div className="card" style={{ overflow: 'hidden' }}>
                <div className="card-head"><h2>{t('gradeQueue')} · {data.queue.length}</h2>
                  {data.queue[0] && <button className="btn btn-primary btn-sm" onClick={() => nav(`/t/submission/${data.queue[0].id}`)}>{t('open')}</button>}</div>
                {data.queue.length === 0 && <div className="faint" style={{ padding: '0 20px 18px' }}>{t('queueEmpty')}</div>}
                {data.queue.slice(0, 6).map((r) => (
                  <div key={r.id} className="list-item" onClick={() => nav(`/t/submission/${r.id}`)}>
                    <Avatar sm name={r.student.name} />
                    <div className="grow">
                      <div className="ellipsis" style={{ fontWeight: 500 }}>{r.student.name} <span className="faint">· {r.student.group}</span></div>
                      <div className="faint ellipsis"><span className="dot" style={{ display: 'inline-block', marginRight: 6, background: meta.courses.find((c) => c.id === r.assignment.courseId)?.color }} />{tr(r.assignment.title)} · #{r.attempt} · {f.date(r.createdAt)}</div>
                    </div>
                    <StatePill state={r.state} latest={r} />
                  </div>
                ))}
              </div>
              <div className="card" style={{ overflow: 'hidden' }}>
                <div className="card-head"><h2>{t('recent')}</h2></div>
                {data.recent.map((r) => (
                  <div key={r.id} className="list-item" onClick={() => nav(`/t/submission/${r.id}`)}>
                    <Avatar sm name={r.student.name} />
                    <div className="grow">
                      <div className="ellipsis" style={{ fontWeight: 500 }}>{r.student.name}</div>
                      <div className="faint ellipsis">{tr(r.assignment.title)} · #{r.attempt} · {f.dateTime(r.createdAt)}</div>
                    </div>
                    <StatePill state={r.state} latest={r} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
