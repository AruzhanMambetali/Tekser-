import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { api, session, type Meta } from '../api';
import { useI18n } from '../i18n';
import { Avatar, Loading } from './ui';
import { Logo } from './Logo';
import { ThemeControls } from './ThemeControls';

const MetaCtx = createContext<Meta>(null!);
export const useMeta = () => useContext(MetaCtx);

/** Teacher scope (course + group) — kept in the URL so links are shareable, remembered between visits. */
export function useScope() {
  const [params, setParams] = useSearchParams();
  const course = params.get('course') ?? localStorage.getItem('scope.course') ?? '';
  const group = params.get('group') ?? localStorage.getItem('scope.group') ?? '';
  const set = (k: 'course' | 'group', v: string) => {
    localStorage.setItem('scope.' + k, v);
    const p = new URLSearchParams(params);
    p.set('course', k === 'course' ? v : course);
    p.set('group', k === 'group' ? v : group);
    setParams(p, { replace: true });
  };
  const qs = new URLSearchParams({ ...(course && { courseId: course }), ...(group && { groupId: group }) }).toString();
  return { course, group, setCourse: (v: string) => set('course', v), setGroup: (v: string) => set('group', v), qs };
}

export function Layout() {
  const { t, tr } = useI18n();
  const [meta, setMeta] = useState<Meta | null>(null);
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const loc = useLocation();
  useEffect(() => { api<Meta>('/meta').then(setMeta).catch(() => nav('/login')); }, []); // eslint-disable-line
  useEffect(() => setOpen(false), [loc.pathname]);
  if (!meta) return <Loading />;
  const me = meta.me;
  const isStudent = me.role === 'student';
  const base = isStudent ? '/s' : '/t';
  const logout = () => { session.set(null); nav('/login'); };

  const links: ReactNode = isStudent ? (
    <>
      <NavLink end to="/s" className="nav-link">{t('myAssignments')}</NavLink>
      <div className="nav-section">{t('myCourses')}</div>
      {meta.courses.map((c) => (
        <NavLink key={c.id} to={`/s/course/${c.id}`} className="nav-link">
          <span className="dot" style={{ background: c.color }} /><span className="ellipsis">{tr(c.title)}</span>
        </NavLink>
      ))}
    </>
  ) : (
    <>
      <NavLink end to="/t" className="nav-link">{t('home')}</NavLink>
      <NavLink to="/t/gradebook" className="nav-link">{t('gradebook')}</NavLink>
      <NavLink to="/t/new" className="nav-link">{t('newAssignment')}</NavLink>
      <div className="nav-section">{t('myCourses')}</div>
      {meta.courses.map((c) => (
        <NavLink key={c.id} to={`/t?course=${c.id}`} className={() => `nav-link ${new URLSearchParams(loc.search).get('course') === c.id && loc.pathname === '/t' ? 'active' : ''}`}>
          <span className="dot" style={{ background: c.color }} /><span className="ellipsis">{tr(c.title)}</span>
        </NavLink>
      ))}
    </>
  );

  return (
    <MetaCtx.Provider value={meta}>
      <div className="mobile-bar">
        <button className="btn btn-sm" onClick={() => setOpen(true)} aria-label="menu">☰</button>
        <Logo size={28} tagline={false} />
      </div>
      <div className="app">
        <aside className={`sidebar ${open ? 'open' : ''}`}>
          <NavLink to={base} className="brand" style={{ color: 'inherit' }}>
            <Logo size={38} />
          </NavLink>
          {links}
          <div className="sidebar-foot">
            <ThemeControls />
            <div className="me">
              <Avatar name={me.name} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="ellipsis" style={{ fontWeight: 500 }}>{me.name}</div>
                <small>{t(me.role)}{me.group ? ` · ${me.group.name}` : ''}</small>
              </div>
              <button className="btn btn-sm" title={t('logout')} onClick={logout}>⎋</button>
            </div>
          </div>
        </aside>
        <main className="main"><Outlet /></main>
      </div>
    </MetaCtx.Provider>
  );
}
