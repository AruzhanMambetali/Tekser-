import { useNavigate } from 'react-router-dom';
import { useApi, type Assignment, type Block, type Course, type Summary } from '../api';
import { useI18n } from '../i18n';
import { useMeta, useScope } from '../components/Layout';
import { ScopeBar } from '../components/ScopeBar';
import { ErrorBox, Loading, STATE_COLOR } from '../components/ui';

type Data = {
  course: Course; blocks: Block[]; assignments: Assignment[];
  students: { id: string; name: string; group: string; avg: number | null; cells: Record<string, Summary | null> }[];
};

export default function Gradebook() {
  const { t, tr } = useI18n();
  const meta = useMeta();
  const nav = useNavigate();
  const { course, group } = useScope();
  const cid = course || meta.courses[0]?.id;
  const { data, error } = useApi<Data>(cid ? `/courses/${cid}/gradebook${group ? `?groupId=${group}` : ''}` : null);

  const cell = (s: Summary | null) => {
    if (!s) return <span className="cell gray">—</span>;
    const label = s.state === 'graded' ? s.score : s.state === 'awaiting' ? `${s.testsPassed}/${s.testsTotal}` : s.state === 'checking' ? '…' : '✕';
    return <span className={`cell ${STATE_COLOR[s.state]}`} title={t('s_' + s.state)} onClick={() => nav(`/t/submission/${s.id}`)}>{label}</span>;
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{data ? t('gbTitle', { course: tr(data.course.title) }) : t('gradebook')}</h1>
          <div className="sub">{t('semester')}</div>
        </div>
      </div>
      <ScopeBar requireCourse />
      {error && <ErrorBox msg={error} />}
      {!data ? <Loading /> : (
        <>
          <div className="legend" style={{ marginBottom: 12 }}>
            <span><span className="cell green">90</span> {t('s_graded')}</span>
            <span><span className="cell amber">7/10</span> {t('s_awaiting')}</span>
            <span><span className="cell red">✕</span> {t('s_build_error')} / {t('s_timeout')}</span>
            <span><span className="cell gray">—</span> {t('s_not_submitted')}</span>
          </div>
          <div className="card table-wrap">
            <table className="gb">
              <thead>
                <tr>
                  <th className="sticky" rowSpan={2}>{t('studentCol')}</th>
                  {data.blocks.map((b) => {
                    const n = data.assignments.filter((a) => a.blockId === b.id).length;
                    return n ? <th key={b.id} colSpan={n} className="blockhead">{t(b.kind)}</th> : null;
                  })}
                  <th rowSpan={2}>{t('avg')}</th>
                </tr>
                <tr>
                  {data.blocks.flatMap((b) => data.assignments.filter((a) => a.blockId === b.id)).map((a) => (
                    <th key={a.id} title={tr(a.title)} style={{ cursor: 'pointer', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }}
                      onClick={() => nav(`/t/assignment/${a.id}${group ? `?group=${group}` : ''}`)}>{tr(a.title).split('.')[0]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.students.map((s) => (
                  <tr key={s.id}>
                    <td className="sticky"><div style={{ fontWeight: 500 }}>{s.name}</div><div className="faint">{s.group}</div></td>
                    {data.blocks.flatMap((b) => data.assignments.filter((a) => a.blockId === b.id)).map((a) => <td key={a.id}>{cell(s.cells[a.id])}</td>)}
                    <td style={{ fontWeight: 700 }}>{s.avg ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
