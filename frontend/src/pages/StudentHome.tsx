import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../api';
import { useI18n } from '../i18n';
import { useMeta } from '../components/Layout';
import { CourseBlocks, FlatList, matchFilter, type Filter, type StudentAssignment } from '../components/AssignmentList';
import { Chips, ErrorBox, Kpi, Loading, SearchIcon, Seg, StatePill, useFmt } from '../components/ui';

type Overview = { assignments: StudentAssignment[]; stats: { active: number; awaiting: number; needsFix: number; avgScore: number | null; gradedCount: number } };

export default function StudentHome() {
  const { t, tr } = useI18n();
  const meta = useMeta();
  const f = useFmt();
  const nav = useNavigate();
  const { data, error } = useApi<Overview>('/student/overview');
  const [view, setView] = useState<'course' | 'deadline'>(() => (localStorage.getItem('s.view') as any) || 'course');
  const [filter, setFilter] = useState<Filter>('all');
  const [courseF, setCourseF] = useState('all');
  const [q, setQ] = useState('');
  if (error) return <ErrorBox msg={error} />;
  if (!data) return <Loading />;

  const all = data.assignments;
  const filtered = all.filter((a) => matchFilter(a, filter) && (courseF === 'all' || a.courseId === courseF) && tr(a.title).toLowerCase().includes(q.toLowerCase()));
  const upcoming = all
    .filter((a) => new Date(a.deadline) > new Date() && a.state !== 'graded')
    .sort((x, y) => x.deadline.localeCompare(y.deadline)).slice(0, 4);
  const setV = (v: 'course' | 'deadline') => { localStorage.setItem('s.view', v); setView(v); };
  const count = (fl: Filter) => all.filter((a) => matchFilter(a, fl) && (courseF === 'all' || a.courseId === courseF)).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('myAssignments')}</h1>
          <div className="sub">{t('semester')} · {meta.me.group?.name}</div>
        </div>
      </div>

      <div className="kpis">
        <Kpi label={t('kActive')} value={data.stats.active} hint={t('kActiveHint')} />
        <Kpi label={t('kAwaiting')} value={data.stats.awaiting} hint={t('kAwaitingHint')} />
        <Kpi label={t('kFix')} value={<span style={{ color: data.stats.needsFix ? 'var(--red)' : undefined }}>{data.stats.needsFix}</span>} hint={t('kFixHint')} />
        <Kpi label={t('kAvg')} value={data.stats.avgScore ?? '—'} hint={t('kAvgHint', { n: data.stats.gradedCount })} />
      </div>

      {upcoming.length > 0 && (
        <>
          <h2 style={{ marginBottom: 12 }}>{t('upcoming')}</h2>
          <div className="deadline-strip">
            {upcoming.map((a) => {
              const urgent = new Date(a.deadline).getTime() - Date.now() < 3 * 864e5;
              return (
                <div key={a.id} className="card dl-card" style={{ ['--c' as any]: a.course.color }} onClick={() => nav(`/s/assignment/${a.id}`)}>
                  <div className={`dl-when ${urgent ? 'urgent' : ''}`}>{f.left(a.deadline)} · {f.date(a.deadline)}</div>
                  <div style={{ fontWeight: 600, margin: '4px 0 2px' }} className="ellipsis">{tr(a.title)}</div>
                  <div className="faint ellipsis" style={{ marginBottom: 8 }}>{tr(a.course.title)}</div>
                  <StatePill state={a.state} latest={a.latest} deadline={a.deadline} />
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="row" style={{ marginBottom: 12, gap: 12 }}>
        <Seg value={view} onChange={setV} options={[{ value: 'course', label: t('byCourse') }, { value: 'deadline', label: t('byDeadline') }]} />
        <select className="input" style={{ width: 'auto' }} value={courseF} onChange={(e) => setCourseF(e.target.value)}>
          <option value="all">{t('allCourses')}</option>
          {meta.courses.map((c) => <option key={c.id} value={c.id}>{tr(c.title)}</option>)}
        </select>
        <span className="spacer" />
        <div className="search"><SearchIcon /><input className="input" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <div style={{ marginBottom: 20 }}>
        <Chips value={filter} onChange={setFilter} options={[
          { value: 'all', label: t('all'), count: count('all') },
          { value: 'todo', label: t('fTodo'), count: count('todo') },
          { value: 'checking', label: t('fChecking'), count: count('checking') },
          { value: 'errors', label: t('fErrors'), count: count('errors') },
          { value: 'graded', label: t('fGraded'), count: count('graded') },
        ]} />
      </div>

      {filtered.length === 0 && <div className="card empty">{t('noItems')}</div>}
      {view === 'deadline' ? (filtered.length > 0 && <FlatList items={filtered} />) : (
        meta.courses.map((c) => {
          const items = filtered.filter((a) => a.courseId === c.id);
          if (!items.length) return null;
          return (
            <section key={c.id} className="course-section">
              <div className="course-title">
                <span className="dot" style={{ background: c.color, width: 12, height: 12 }} />
                <h2 style={{ cursor: 'pointer' }} onClick={() => nav(`/s/course/${c.id}`)}>{tr(c.title)}</h2>
                <span className="faint">{c.teacher?.name}</span>
              </div>
              <CourseBlocks course={c} items={items} />
            </section>
          );
        })
      )}
    </>
  );
}
