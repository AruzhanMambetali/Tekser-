import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, type Assignment } from '../api';
import { useI18n } from '../i18n';
import { useMeta } from '../components/Layout';
import { ErrorBox } from '../components/ui';

const presets = {
  node: { image: 'node:20-alpine', build: 'npm ci', run: 'npm start', test: 'npm test' },
  java: { image: 'maven:3.9-eclipse-temurin-21', build: 'mvn -q package -DskipTests', run: 'java -jar target/app.jar', test: 'mvn -q test' },
  python: { image: 'python:3.12-slim', build: 'pip install -r requirements.txt', run: 'python main.py', test: 'pytest -q' },
};

export default function NewAssignment() {
  const { t, tr } = useI18n();
  const meta = useMeta();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const firstCourse = params.get('course') || meta.courses[0]?.id || '';
  const [f, setF] = useState({
    courseId: firstCourse, blockId: `${firstCourse}-m2`, type: 'lab', title: '', description: '', deadline: '',
    groupIds: meta.courses.find((c) => c.id === firstCourse)?.groupIds ?? [], ...presets.node,
    tests: 'GET /items returns list\nPOST /items creates item\nvalidation errors return 400',
    timeSec: 120, memMb: 512, cpu: 1, network: false, maxAttempts: 5,
  });
  const [err, setErr] = useState('');
  const set = (k: string, v: any) => setF((p) => ({ ...p, [k]: v }));
  const course = meta.courses.find((c) => c.id === f.courseId);
  const changeCourse = (id: string) => setF((p) => ({ ...p, courseId: id, blockId: `${id}-m2`, groupIds: meta.courses.find((c) => c.id === id)?.groupIds ?? [] }));
  const toggleGroup = (g: string) => set('groupIds', f.groupIds.includes(g) ? f.groupIds.filter((x) => x !== g) : [...f.groupIds, g]);

  const submit = async () => {
    setErr('');
    try {
      const a = await api<Assignment>('/assignments', { method: 'POST', body: JSON.stringify({ ...f, testNames: f.tests.split('\n').map((s) => s.trim()).filter(Boolean) }) });
      nav(`/t/assignment/${a.id}`);
    } catch (e: any) { setErr(e.message); }
  };

  return (
    <>
      <div className="page-head">
        <div><h1>{t('naTitle')}</h1><div className="sub">{t('naSub')}</div></div>
        <div className="row"><button className="btn" onClick={() => nav(-1)}>{t('cancel')}</button><button className="btn btn-primary" onClick={submit}>{t('publish')}</button></div>
      </div>
      {err && <div style={{ marginBottom: 16 }}><ErrorBox msg={err} /></div>}
      <div className="two-col">
        <div className="stack">
          <div className="card card-pad grid">
            <h2>{t('basics')}</h2>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <label className="field">{t('course')}
                <select className="input" value={f.courseId} onChange={(e) => changeCourse(e.target.value)}>
                  {meta.courses.map((c) => <option key={c.id} value={c.id}>{tr(c.title)}</option>)}
                </select>
              </label>
              <label className="field">{t('block')}
                <select className="input" value={f.blockId} onChange={(e) => set('blockId', e.target.value)}>
                  {meta.blocks.filter((b) => b.courseId === f.courseId).map((b) => <option key={b.id} value={b.id}>{t(b.kind)}</option>)}
                </select>
              </label>
            </div>
            <label className="field">{t('titleL')}<input className="input" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="ЛР-5. ..." /></label>
            <label className="field">{t('description')}<textarea className="input" value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <label className="field">{t('type')}
                <select className="input" value={f.type} onChange={(e) => set('type', e.target.value)}>
                  {['lab', 'project', 'quiz'].map((x) => <option key={x} value={x}>{t(x)}</option>)}
                </select>
              </label>
              <label className="field">{t('deadline')}<input className="input" type="datetime-local" value={f.deadline} onChange={(e) => set('deadline', e.target.value)} /></label>
            </div>
            <div className="field">{t('forGroups')}
              <div className="chips">
                {meta.groups.filter((g) => course?.groupIds.includes(g.id)).map((g) => (
                  <button key={g.id} className={`chip ${f.groupIds.includes(g.id) ? 'on' : ''}`} onClick={() => toggleGroup(g.id)}>{f.groupIds.includes(g.id) ? '✓ ' : ''}{g.name}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="card card-pad grid">
            <div className="row"><h2>{t('env')}</h2><span className="spacer" />
              {Object.keys(presets).map((p) => <button key={p} className="chip" onClick={() => setF((x) => ({ ...x, ...presets[p as keyof typeof presets] }))}>{p}</button>)}
            </div>
            <label className="field">{t('image')}<input className="input mono" value={f.image} onChange={(e) => set('image', e.target.value)} /></label>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
              <label className="field">{t('build')}<input className="input mono" value={f.build} onChange={(e) => set('build', e.target.value)} /></label>
              <label className="field">{t('run')}<input className="input mono" value={f.run} onChange={(e) => set('run', e.target.value)} /></label>
              <label className="field">{t('testCmd')}<input className="input mono" value={f.test} onChange={(e) => set('test', e.target.value)} /></label>
            </div>
            <label className="field">{t('autotests')}<textarea className="input mono" rows={5} value={f.tests} onChange={(e) => set('tests', e.target.value)} /></label>
          </div>
        </div>
        <div className="card card-pad grid">
          <h2>{t('limits')}</h2>
          <label className="field">{t('timeLimit')} ({t('sec')})<input className="input" type="number" value={f.timeSec} onChange={(e) => set('timeSec', +e.target.value)} /></label>
          <label className="field">{t('memory')} ({t('mb')})<input className="input" type="number" value={f.memMb} onChange={(e) => set('memMb', +e.target.value)} /></label>
          <label className="field">{t('cpu')}<input className="input" type="number" step="0.5" value={f.cpu} onChange={(e) => set('cpu', +e.target.value)} /></label>
          <label className="row" style={{ fontWeight: 500 }}><input type="checkbox" checked={f.network} onChange={(e) => set('network', e.target.checked)} /> {t('network')}</label>
          <label className="field">{t('attemptsMax')}<input className="input" type="number" value={f.maxAttempts} onChange={(e) => set('maxAttempts', +e.target.value)} /></label>
          <div className="faint">{t('sandboxNote')}</div>
        </div>
      </div>
    </>
  );
}
