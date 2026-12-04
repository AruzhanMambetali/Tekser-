import { Link, useParams } from 'react-router-dom';
import { useApi } from '../api';
import { useI18n } from '../i18n';
import { useMeta } from '../components/Layout';
import { CourseBlocks, type StudentAssignment } from '../components/AssignmentList';
import { ErrorBox, Kpi, Loading } from '../components/ui';

export default function StudentCourse() {
  const { id } = useParams();
  const { t, tr } = useI18n();
  const meta = useMeta();
  const { data, error } = useApi<{ assignments: StudentAssignment[] }>('/student/overview');
  const course = meta.courses.find((c) => c.id === id);
  if (error) return <ErrorBox msg={error} />;
  if (!data || !course) return <Loading />;
  const items = data.assignments.filter((a) => a.courseId === id);
  const graded = items.filter((a) => a.state === 'graded');
  const avg = graded.length ? Math.round(graded.reduce((s, a) => s + (a.latest?.score ?? 0), 0) / graded.length) : null;
  const pct = items.length ? Math.round((graded.length / items.length) * 100) : 0;

  return (
    <>
      <div className="crumbs"><Link to="/s">{t('myAssignments')}</Link> / <span>{tr(course.title)}</span></div>
      <div className="page-head">
        <div>
          <h1 className="row" style={{ gap: 12 }}><span className="dot" style={{ background: course.color, width: 14, height: 14 }} />{tr(course.title)}</h1>
          <div className="sub">{t('teacherLabel')}: {course.teacher?.name} · {meta.me.group?.name}</div>
        </div>
      </div>
      <div className="kpis">
        <div className="card kpi" style={{ ['--c' as any]: course.color }}>
          <div className="kpi-label">{t('progress')}</div>
          <div className="kpi-value">{pct}%</div>
          <div className="progress"><div style={{ width: pct + '%' }} /></div>
          <div className="kpi-hint" style={{ marginTop: 6 }}>{t('doneOf', { a: graded.length, b: items.length })}</div>
        </div>
        <Kpi label={t('kAvg')} value={avg ?? '—'} hint={t('kAvgHint', { n: graded.length })} />
        <Kpi label={t('kFix')} value={items.filter((a) => a.state === 'build_error' || a.state === 'timeout').length} hint={t('kFixHint')} />
      </div>
      <CourseBlocks course={course} items={items} />
    </>
  );
}
