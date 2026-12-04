import { useI18n } from '../i18n';
import { useMeta, useScope } from './Layout';

/**
 * Course + group switcher. A teacher has several courses and teaches them to groups of different
 * streams, so groups are shown grouped by stream and only for the selected course.
 */
export function ScopeBar({ requireCourse }: { requireCourse?: boolean }) {
  const { t, tr } = useI18n();
  const meta = useMeta();
  const { course, group, setCourse, setGroup } = useScope();
  const c = meta.courses.find((x) => x.id === course);
  const groups = meta.groups.filter((g) => !c || c.groupIds.includes(g.id));
  const current = groups.some((g) => g.id === group) ? group : '';
  const streams = meta.streams.filter((s) => groups.some((g) => g.streamId === s.id));

  return (
    <div className="card context-bar">
      <span className="label">{t('course')}</span>
      <div className="chips">
        {!requireCourse && <button className={`chip ${!course ? 'on' : ''}`} onClick={() => setCourse('')}>{t('allCourses')}</button>}
        {meta.courses.map((x) => (
          <button key={x.id} className={`chip ${course === x.id ? 'on' : ''}`} onClick={() => setCourse(x.id)}>
            <span className="dot" style={{ background: x.color }} />{tr(x.title)}
          </button>
        ))}
      </div>
      <div className="vsep" />
      <span className="label">{t('groups')}</span>
      <div className="chips" style={{ alignItems: 'center' }}>
        <button className={`chip ${!current ? 'on' : ''}`} onClick={() => setGroup('')}>{t('allGroups')}</button>
        {streams.map((s) => (
          <span key={s.id} className="stream-group">
            <small>{tr(s.name)}:</small>
            {groups.filter((g) => g.streamId === s.id).map((g) => (
              <button key={g.id} className={`chip ${current === g.id ? 'on' : ''}`} onClick={() => setGroup(g.id)}>{g.name}</button>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
