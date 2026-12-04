import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, useApi, type Assignment, type Summary, type User } from '../api';
import { useI18n } from '../i18n';
import { useMeta } from '../components/Layout';
import { Avatar, Chevron, ErrorBox, Kpi, Loading, StatePill, useFmt } from '../components/ui';

type Test = { name: string; ok: boolean; ms: number; expected?: string; actual?: string; message?: string };
type Sub = Summary & {
  assignment: Assignment; student: User & { group: { name: string } }; stages: string[]; queuePosition: number | null;
  source: { type: string; name?: string; url?: string; sizeKb?: number }; comment: string;
  result: null | {
    verdict: 'ok' | 'build_error' | 'timeout'; testsPassed: number; testsTotal: number; tests: Test[];
    build: { ok: boolean; durationSec: number; error?: string }; run: { ok: boolean; port?: number };
    metrics: null | { timeSec: number; memMb: number; cpuPct: number; limits: Assignment['limits']; limitExceeded: boolean };
    logs: { stage: string; cmd: string; lines: string[] }[];
  };
  grade: null | { score: number; comment: string; byName: string; at: string };
  previous: Summary | null; attempts: Summary[];
};

function Pipeline({ s }: { s: Sub }) {
  const { t } = useI18n();
  const stages = s.stages.slice(1, 7);
  const cur = stages.indexOf(s.stage);
  return (
    <div className="pipeline">
      {stages.map((st, i) => {
        const cls = s.status === 'queued' ? '' : i < cur ? 'done' : i === cur ? 'now' : '';
        return (
          <div key={st} className={`step ${cls}`}>
            <div className="n">{cls === 'done' ? '✓' : i + 1}</div>
            <div style={{ fontWeight: 500, fontSize: 13 }}>{t('st_' + st)}</div>
          </div>
        );
      })}
    </div>
  );
}

function Bar({ label, value, max, unit, color }: { label: string; value: number; max: number; unit: string; color?: string }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="bar-row">
      <div className="row"><span className="muted">{label}</span><b>{value} {unit} / {max} {unit}</b></div>
      <div className="progress"><div style={{ width: pct + '%', background: color ?? (pct > 90 ? 'var(--red)' : 'var(--primary)') }} /></div>
    </div>
  );
}

function GradePanel({ s, onSaved }: { s: Sub; onSaved: () => void }) {
  const { t } = useI18n();
  const nav = useNavigate();
  const suggested = s.result?.verdict === 'ok' ? Math.round(50 + (s.result.testsPassed / s.result.testsTotal) * 50) : 0;
  const [score, setScore] = useState<string>(String(s.grade?.score ?? suggested));
  const [comment, setComment] = useState(s.grade?.comment ?? '');
  const [msg, setMsg] = useState('');
  useEffect(() => { setScore(String(s.grade?.score ?? suggested)); setComment(s.grade?.comment ?? ''); setMsg(''); }, [s.id]); // eslint-disable-line

  const save = async (next: boolean) => {
    try {
      await api(`/submissions/${s.id}/grade`, { method: 'POST', body: JSON.stringify({ score: Number(score), comment }) });
      setMsg(t('saved'));
      onSaved();
      if (next) {
        const group = localStorage.getItem('scope.group') || '';
        const list = await api<{ rows: { latest: Summary | null; state: string }[] }>(`/assignments/${s.assignment.id}/submissions${group ? `?groupId=${group}` : ''}`);
        const n = list.rows.find((r) => r.state === 'awaiting' && r.latest && r.latest.id !== s.id);
        if (n?.latest) nav(`/t/submission/${n.latest.id}`); else setMsg(t('queueEmpty'));
      }
    } catch (e: any) { setMsg(e.message); }
  };

  return (
    <div className="card card-pad">
      <h2 style={{ marginBottom: 14 }}>{t('grading')}</h2>
      <label className="field">{t('score')} (0–100)
        <div className="row"><input className="input" type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} style={{ width: 110, fontSize: 20, fontWeight: 600 }} />
          <span className="faint">/ 100</span></div>
      </label>
      <div className="row" style={{ margin: '10px 0' }}>
        {[100, 90, 80, 70, 50].map((v) => <button key={v} className="chip" onClick={() => setScore(String(v))}>{v}</button>)}
      </div>
      <label className="field">{t('comment')}
        <textarea className="input" value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>
      <div className="stack" style={{ gap: 8, marginTop: 14 }}>
        <button className="btn btn-primary btn-block" onClick={() => save(true)}>{t('saveNext')} →</button>
        <button className="btn btn-block" onClick={() => save(false)}>{t('save')}</button>
      </div>
      {msg && <div className="faint" style={{ marginTop: 10, textAlign: 'center' }}>{msg}</div>}
    </div>
  );
}

export default function SubmissionPage() {
  const { id } = useParams();
  const { t, tr } = useI18n();
  const f = useFmt();
  const nav = useNavigate();
  const meta = useMeta();
  const teacher = meta.me.role !== 'student';
  const { data: s, error, reload } = useApi<Sub>(`/submissions/${id}`, (d) => (d && d.status !== 'done' ? 1000 : false));
  const [onlyFailed, setOnlyFailed] = useState(false);
  const [openLog, setOpenLog] = useState<string | null>(null);
  if (error) return <ErrorBox msg={error} />;
  if (!s) return <Loading />;

  const a = s.assignment;
  const r = s.result;
  const crumbs = teacher ? (
    <div className="crumbs"><Link to="/t">{t('home')}</Link> / <Link to={`/t/assignment/${a.id}`}>{tr(a.title)}</Link> / <span>{s.student.name}</span></div>
  ) : (
    <div className="crumbs"><Link to="/s">{t('myAssignments')}</Link> / <Link to={`/s/assignment/${a.id}`}>{tr(a.title)}</Link> / <span>{t('attempt')} #{s.attempt}</span></div>
  );

  // ---------- live progress
  if (s.status !== 'done') {
    return (
      <>
        {crumbs}
        <div className="page-head"><div><h1>{t('checkProgress')} · #{s.attempt}</h1><div className="sub">{tr(a.title)} · {f.dateTime(s.createdAt)}</div></div>
          <StatePill state="checking" /></div>
        <div className="card card-pad stack">
          <Pipeline s={s} />
          {s.queuePosition && <div className="muted">{t('queuePos', { n: s.queuePosition })}</div>}
          <div className="log">{`$ tekser check --image ${a.env.image} --cpus ${a.limits.cpu} --memory ${a.limits.memMb}m --network none\n> source: ${s.source.name ?? s.source.url}\n> stage: ${s.stage}…`}</div>
          <div className="faint">{t('liveNote')}</div>
        </div>
      </>
    );
  }

  // ---------- report
  const failed = r?.tests.filter((x) => !x.ok).length ?? 0;
  const tests = (r?.tests ?? []).filter((x) => !onlyFailed || !x.ok);
  const delta = s.previous?.testsPassed != null && r ? r.testsPassed - s.previous.testsPassed : null;
  const verdictPill = r?.verdict === 'build_error' ? <span className="pill red">{t('s_build_error')}</span>
    : r?.verdict === 'timeout' ? <span className="pill red">{t('s_timeout')}</span>
    : <StatePill state={s.state} latest={s} />;

  return (
    <>
      {crumbs}
      <div className="page-head">
        <div>
          <h1>{t('reportTitle', { n: s.attempt })}</h1>
          <div className="sub">{tr(a.title)} · {f.dateTime(s.createdAt)} · {s.source.type === 'git' ? s.source.url : s.source.name}</div>
          {teacher && <div className="row" style={{ marginTop: 10 }}><Avatar sm name={s.student.name} /><b>{s.student.name}</b><span className="tag">{s.student.group.name}</span></div>}
        </div>
        {verdictPill}
      </div>

      <div className="kpis">
        <Kpi label={t('build')} value={r?.build.ok ? t('success') : <span style={{ color: 'var(--red)' }}>{t('failed')}</span>} hint={`${r?.build.durationSec} ${t('sec')}${r?.build.ok ? ', ' + t('withoutErrors') : ''}`} />
        <Kpi label={t('run')} value={r?.run.ok ? t('success') : t('notRun')} hint={r?.run.port ? `${t('port')} ${r.run.port}` : undefined} />
        <Kpi label={t('testsCap')} value={r?.tests.length ? `${r.testsPassed} / ${r.testsTotal}` : '—'}
          hint={delta != null ? <span className={delta >= 0 ? 'delta-up' : 'delta-down'}>{delta >= 0 ? '▲ +' : '▼ '}{delta} · {t('vsPrev', { n: s.attempt - 1 })}</span> : undefined} />
        <Kpi label={t('testTime')} value={r?.metrics ? `${r.metrics.timeSec} ${t('sec')}` : '—'} hint={`${t('limit')} ${a.limits.timeSec} ${t('sec')}`} />
        <Kpi label={t('peakMem')} value={r?.metrics ? `${r.metrics.memMb} ${t('mb')}` : '—'} hint={`${t('limit')} ${a.limits.memMb} ${t('mb')}`} />
      </div>

      <div className="two-col">
        <div className="stack">
          {r?.verdict === 'build_error' ? (
            <div className="card card-pad">
              <h2 style={{ color: 'var(--red)' }}>{t('buildFailed')}</h2>
              <div className="muted" style={{ margin: '6px 0 10px' }}>{t('buildFailedHint')}</div>
              <div className="log">{r.build.error}</div>
            </div>
          ) : (
            <div className="card" style={{ overflow: 'hidden' }}>
              <div className="card-head">
                <h2>{t('testsPassed', { a: r!.testsPassed, b: r!.testsTotal })}</h2>
                <div className="chips">
                  <button className={`chip ${!onlyFailed ? 'on' : ''}`} onClick={() => setOnlyFailed(false)}>{t('all')}</button>
                  <button className={`chip ${onlyFailed ? 'on' : ''}`} onClick={() => setOnlyFailed(true)}>{t('failedOnly')} · {failed}</button>
                </div>
              </div>
              {tests.map((x) => (
                <div key={x.name} className="test-item">
                  <div className={x.ok ? 'icon-ok' : 'icon-bad'}>{x.ok ? '✓' : '✕'}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row"><span>{x.name}</span><span className="spacer" /><span className="faint">{x.ms} ms</span></div>
                    {!x.ok && (
                      <div className="fail-box">
                        <div className="row" style={{ gap: 18 }}>
                          <span className="muted">{t('expected')}: <b>{x.expected}</b></span>
                          <span className="muted">{t('actual')}: <span className="act">{x.actual}</span></span>
                        </div>
                        <div className="mono" style={{ marginTop: 6 }}>{x.message}</div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="card" style={{ overflow: 'hidden' }}>
            <div className="card-head"><h2>{t('logs')}</h2></div>
            {r?.logs.map((l) => (
              <div key={l.stage} style={{ padding: '12px 20px', borderTop: '1px solid var(--border)' }}>
                <div className="row">
                  <div><div style={{ fontWeight: 500 }}>{t('st_' + l.stage)}</div><div className="mono faint">{l.cmd} · {l.lines.length} {t('lines')}</div></div>
                  <span className="spacer" />
                  <button className="link-btn" onClick={() => setOpenLog(openLog === l.stage ? null : l.stage)}>{openLog === l.stage ? t('hide') : t('show')}</button>
                </div>
                {openLog === l.stage && <div className="log">{l.lines.join('\n')}</div>}
              </div>
            ))}
          </div>
        </div>

        <div className="stack">
          {teacher ? <GradePanel s={s} onSaved={reload} /> : (
            <div className="card card-pad">
              <h2 style={{ marginBottom: 10 }}>{t('teacherGrade')}</h2>
              {s.grade ? (
                <>
                  <div><span className="score-big">{s.grade.score}</span> <span className="muted">/ 100</span></div>
                  <p>{s.grade.comment}</p>
                  <div className="faint">{s.grade.byName} · {f.dateTime(s.grade.at)}</div>
                </>
              ) : <div className="muted">{t('notGraded')}</div>}
              <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={() => nav(`/s/assignment/${a.id}`)}>{t('sendFixed')}</button>
            </div>
          )}

          {r?.metrics && (
            <div className="card card-pad">
              <div className="row" style={{ marginBottom: 14 }}>
                <h2>{t('perf')}</h2><span className="spacer" />
                <span className={`pill ${r.metrics.limitExceeded ? 'red' : 'green'}`}>{r.metrics.limitExceeded ? t('limitsBad') : t('limitsOk')}</span>
              </div>
              <Bar label={t('testTime')} value={r.metrics.timeSec} max={a.limits.timeSec} unit={t('sec')} />
              <Bar label={t('peakMem')} value={r.metrics.memMb} max={a.limits.memMb} unit={t('mb')} />
              <Bar label={t('avgCpu')} value={r.metrics.cpuPct} max={100} unit="%" />
            </div>
          )}

          <div className="card" style={{ overflow: 'hidden' }}>
            <div className="card-head"><h2>{t('history')}</h2></div>
            {s.attempts.map((x) => (
              <div key={x.id} className="list-item" style={x.id === s.id ? { background: 'var(--primary-soft)' } : undefined}
                onClick={() => nav(`/${teacher ? 't' : 's'}/submission/${x.id}`)}>
                <div className="grow"><div style={{ fontWeight: 500 }}>{t('attempt')} #{x.attempt}</div><div className="faint">{f.dateTime(x.createdAt)}</div></div>
                <StatePill state={x.state} latest={x} />
                <span className="faint"><Chevron /></span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
