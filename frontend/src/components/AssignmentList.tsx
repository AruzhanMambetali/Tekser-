import { useNavigate } from 'react-router-dom';
import type { Assignment, Course, State, Summary } from '../api';
import { useI18n } from '../i18n';
import { useMeta } from './Layout';
import { Chevron, CourseTag, StatePill, useFmt } from './ui';

export type StudentAssignment = Assignment & { latest: Summary | null; attemptsUsed: number; state: State };

export type Filter = 'all' | 'todo' | 'checking' | 'errors' | 'graded';
export const matchFilter = (a: StudentAssignment, f: Filter) => {
  switch (f) {
    case 'todo': return a.state === 'not_submitted';
    case 'checking': return a.state === 'checking' || a.state === 'awaiting';
    case 'errors': return a.state === 'build_error' || a.state === 'timeout';
    case 'graded': return a.state === 'graded';
    default: return true;
  }
};

function Row({ a, showCourse }: { a: StudentAssignment; showCourse?: boolean }) {
  const nav = useNavigate();
  const { tr } = useI18n();
  const f = useFmt();
  const left = f.left(a.deadline);
  const soon = left && new Date(a.deadline).getTime() - Date.now() < 3 * 864e5 && a.state !== 'graded';
  return (
    <div className="a-row" onClick={() => nav(`/s/assignment/${a.id}`)}>
      <div style={{ minWidth: 0 }}>
        <div className="title ellipsis">{tr(a.title)}</div>
        {showCourse && <div style={{ marginTop: 4 }}><CourseTag course={a.course} /></div>}
      </div>
      <div className={`hide-sm deadline ${soon ? 'soon' : ''}`}>
        {f.dateTime(a.deadline)}
        {left && <div className="faint" style={{ color: soon ? 'var(--red)' : undefined }}>{left}</div>}
      </div>
      <div><StatePill state={a.state} latest={a.latest} deadline={a.deadline} /></div>
      <div className="hide-sm" style={{ color: 'var(--faint)' }}><Chevron /></div>
    </div>
  );
}

/** Assignments of one course split into blocks (Module 1 → RK1, Module 2 → RK2, Final project). */
export function CourseBlocks({ course, items }: { course: Course; items: StudentAssignment[] }) {
  const { t } = useI18n();
  const meta = useMeta();
  const bl = meta.blocks.filter((b) => b.courseId === course.id).sort((a, b) => a.order - b.order);
  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      {bl.map((b) => {
        const list = items.filter((a) => a.blockId === b.id).sort((x, y) => x.deadline.localeCompare(y.deadline));
        if (!list.length) return null;
        const graded = list.filter((a) => a.state === 'graded').length;
        return (
          <div key={b.id}>
            <div className="block-label">{t(b.kind)}<span className="spacer" /><span className="faint">{t('doneOf', { a: graded, b: list.length })}</span></div>
            {list.map((a) => <Row key={a.id} a={a} />)}
          </div>
        );
      })}
    </div>
  );
}

export function FlatList({ items }: { items: StudentAssignment[] }) {
  const sorted = [...items].sort((x, y) => {
    const past = (a: StudentAssignment) => (new Date(a.deadline) < new Date() ? 1 : 0);
    return past(x) - past(y) || x.deadline.localeCompare(y.deadline);
  });
  return <div className="card" style={{ overflow: 'hidden' }}>{sorted.map((a) => <Row key={a.id} a={a} showCourse />)}</div>;
}
