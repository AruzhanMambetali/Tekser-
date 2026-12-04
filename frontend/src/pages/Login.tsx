import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, session, type User } from '../api';
import { useI18n } from '../i18n';
import { Avatar } from '../components/ui';
import { Logo } from '../components/Logo';
import { ThemeControls } from '../components/ThemeControls';

export default function Login() {
  const { t } = useI18n();
  const [users, setUsers] = useState<(User & { group: string | null })[]>([]);
  const [err, setErr] = useState('');
  const nav = useNavigate();
  useEffect(() => { api('/auth/demo-users').then(setUsers).catch((e) => setErr(e.message)); }, []);

  const login = async (id: string) => {
    let user: User;
    try {
      ({ user } = await api<{ user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ userId: id }) }));
    } catch (e: any) {
      setErr(`${t('loginFailed')}: ${e.message}`);
      return;
    }
    session.set(user);
    localStorage.removeItem('scope.course');
    localStorage.removeItem('scope.group');
    nav(user.role === 'student' ? '/s' : '/t');
  };

  return (
    <div className="login">
      <div className="card login-card">
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 28 }}><Logo size={56} /></div>
        <h1 style={{ fontSize: 24 }}>{t('loginTitle')}</h1>
        <p className="sub" style={{ marginBottom: 24 }}>{t('loginSub')}</p>
        <div className="nav-section" style={{ margin: '0 0 8px' }}>{t('demoAccounts')}</div>
        {err && <div className="error">{err}</div>}
        <div className="stack" style={{ gap: 8 }}>
          {users.map((u) => (
            <button key={u.id} className="role-btn" onClick={() => login(u.id)}>
              <Avatar name={u.name} />
              <div><div style={{ fontWeight: 500 }}>{u.name}</div><div className="faint">{t(u.role)}{u.group ? ` · ${u.group}` : ''}</div></div>
            </button>
          ))}
        </div>
        <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center' }}><ThemeControls /></div>
      </div>
    </div>
  );
}
