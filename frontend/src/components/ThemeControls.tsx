import { useI18n } from '../i18n';
import { useTheme } from '../theme';

/** Light/dark switch + accent colour picker + language. Shown in the sidebar and on the login page. */
export function ThemeControls() {
  const { mode, accent, setMode, setAccent } = useTheme();
  const { lang, setLang, t } = useI18n();
  return (
    <div className="theme-controls">
      <div className="seg" role="group" aria-label={t('themeMode')}>
        <button className={mode === 'light' ? 'on' : ''} onClick={() => setMode('light')} title={t('light')}>☀</button>
        <button className={mode === 'dark' ? 'on' : ''} onClick={() => setMode('dark')} title={t('dark')}>☾</button>
      </div>
      <div className="accent-pick" role="group" aria-label={t('accent')}>
        <button className={`swatch blue ${accent === 'blue' ? 'on' : ''}`} onClick={() => setAccent('blue')} title={t('blue')} />
        <button className={`swatch red ${accent === 'red' ? 'on' : ''}`} onClick={() => setAccent('red')} title={t('red')} />
      </div>
      <div className="seg">
        <button className={lang === 'ru' ? 'on' : ''} onClick={() => setLang('ru')}>RU</button>
        <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
      </div>
    </div>
  );
}
