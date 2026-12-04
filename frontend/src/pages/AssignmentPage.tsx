import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, useApi, type Assignment, type Summary, type User } from '../api';
import { useI18n } from '../i18n';
import { Chevron, ErrorBox, Loading, Seg, StatePill, useFmt } from '../components/ui';

type Data = Assignment & { attempts: Summary[]; teacher: User };

export default function AssignmentPage() {
  const { id } = useParams();
  const { t, tr } = useI18n();
  const f = useFmt();
  const nav = useNavigate();
  const { data: a, error } = useApi<Data>(`/assignments/${id}`);
  const [mode, setMode] = useState<'zip' | 'git'>('zip');
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [comment, setComment] = useState('');
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const input = useRef<HTMLInputElement>(null);
  if (error) return <ErrorBox msg={error} />;
  if (!a) return <Loading />;

  const used = a.attempts.length;
  const running = a.attempts[0] && a.attempts[0].status !== 'done';
  const blocked = used >= a.maxAttempts ? t('limitReached') : running ? t('stillChecking') : '';
  const canSend = !blocked && !busy && (mode === 'zip' ? !!file : url.trim().length > 0);

  const submit = async () => {
    setBusy(true); setErr('');
    try {
      const fd = new FormData();
      if (mode === 'zip' && file) fd.append('file', file); else fd.append('repoUrl', url.trim());
      fd.append('comment', comment);
      const s = await api<Summary>(`/assignments/${a.id}/submissions`, { method: 'POST', body: fd });
      nav(`/s/submission/${s.id}`);
    } catch (e: any) { setErr(e.message); setBusy(false); }
  };

  return (
    <>
      <div className="crumbs"><Link to="/s">{t('myAssignments')}</Link> / <Link to={`/s/course/${a.courseId}`}>{tr(a.course.title)}</Link> / <span>{t(a.block.kind)}</span></div>
      <div className="page-head">
        <div>
          <h1>{tr(a.title)}</h1>
          <div className="sub">{tr(a.course.title)} · {t('teacherLabel')}: {a.teacher.name}</div>
        </div>
        <div className="row">
          <span className="tag">{t('deadline')}: {f.dateTime(a.deadline)}{f.left(a.deadline) ? ` · ${f.left(a.deadline)}` : ''}</span>
          <span className="tag">{t('attemptsUsed', { a: used, b: a.maxAttempts })}</span>
        </div>
      </div>

      <div className="two-col">
        <div className="stack">
          <div className="card card-pad">
            <h2 style={{ marginBottom: 10 }}>{t('description')}</h2>
            <div>{tr(a.description)}</div>
          </div>
          <div className="card card-pad">
            <h2 style={{ marginBottom: 12 }}>{t('requirements')}</h2>
            <div className="kv">
              <div>{t('platform')}</div><div className="mono">{a.env.image}</div>
              <div>{t('build')}</div><div className="mono">{a.env.build}</div>
              <div>{t('run')}</div><div className="mono">{a.env.run}{a.env.port ? ` · ${t('port')} ${a.env.port}` : ''}</div>
              <div>{t('testsCap')}</div><div className="mono">{a.env.test} — {a.testNames.length} {t('tests')}</div>
              <div>{t('format')}</div><div>{a.format}</div>
            </div>
          </div>

          <div className="card card-pad">
            <h2 style={{ marginBottom: 14 }}>{t('sendNew')}</h2>
            <div style={{ marginBottom: 14 }}>
              <Seg value={mode} onChange={setMode} options={[{ value: 'zip', label: '📄 ' + t('zip') }, { value: 'git', label: '🔗 ' + t('repo') }]} />
            </div>
            {mode === 'zip' ? (
              file ? (
                <div className="file-row">
                  <span style={{ fontSize: 20 }}>🗂️</span>
                  <div style={{ flex: 1 }}><div style={{ fontWeight: 500 }}>{file.name}</div><div className="faint">{(file.size / 1048576).toFixed(1)} {t('mb')} · {t('readyToSend')}</div></div>
                  <button className="btn btn-sm" onClick={() => setFile(null)}>✕</button>
                </div>
              ) : (
                <div className={`drop ${over ? 'over' : ''}`} onClick={() => input.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
                  onDrop={(e) => { e.preventDefault(); setOver(false); const fl = e.dataTransfer.files[0]; if (fl) setFile(fl); }}>
                  <div style={{ fontSize: 22 }}>⇪</div>
                  <div style={{ fontWeight: 500, margin: '6px 0 4px' }}>{t('dropHere')}</div>
                  <div className="faint">{t('dropHint')}</div>
                  <input ref={input} type="file" accept=".zip" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                </div>
              )
            ) : (
              <input className="input" placeholder="https://github.com/username/lab3-rest-api" value={url} onChange={(e) => setUrl(e.target.value)} />
            )}
            <label className="field" style={{ marginTop: 14 }}>{t('versionComment')}
              <input className="input" value={comment} onChange={(e) => setComment(e.target.value)} />
            </label>
            {(err || blocked) && <div className="error" style={{ marginTop: 12 }}>{err || blocked}</div>}
            <div className="row" style={{ marginTop: 16, gap: 14 }}>
              <button className="btn btn-primary" disabled={!canSend} onClick={submit}>{busy ? '…' : t('sendToCheck')}</button>
              <span className="faint">{t('checkTakes')}</span>
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card card-pad">
            <h2 style={{ marginBottom: 10 }}>{t('conditions')}</h2>
            <div className="kv-plain"><span className="muted">{t('timeLimit')}</span><b>≤ {a.limits.timeSec} {t('sec')}</b></div>
            <div className="kv-plain"><span className="muted">{t('memory')}</span><b>≤ {a.limits.memMb} {t('mb')}</b></div>
            <div className="kv-plain"><span className="muted">{t('cpu')}</span><b>{a.limits.cpu}</b></div>
            <div className="kv-plain"><span className="muted">{t('network')}</span><b>{a.limits.network ? t('on') : t('off')}</b></div>
            <div className="faint" style={{ marginTop: 8 }}>{t('sandboxNote')}</div>
          </div>
          <div className="card" style={{ overflow: 'hidden' }}>
            <div className="card-head"><h2>{t('history')}</h2></div>
            {a.attempts.length === 0 && <div className="faint" style={{ padding: '0 20px 18px' }}>{t('noAttempts')}</div>}
            {a.attempts.map((s) => (
              <div key={s.id} className="list-item" onClick={() => nav(`/s/submission/${s.id}`)}>
                <div className="grow"><div style={{ fontWeight: 500 }}>{t('attempt')} #{s.attempt}</div><div className="faint">{f.dateTime(s.createdAt)}</div></div>
                <StatePill state={s.state} latest={s} />
                <span className="faint"><Chevron /></span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
