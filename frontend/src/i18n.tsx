import { createContext, useContext, useState, type ReactNode } from 'react';

export type Lang = 'ru' | 'en';
type Dict = Record<string, string>;

const ru: Dict = {
  appSub: 'Проверка проектов', home: 'Главная', myCourses: 'Мои предметы', reports: 'Отчёты', logout: 'Выйти',
  student: 'Студент', teacher: 'Преподаватель', admin: 'Администратор',
  loginTitle: 'Вход в Tekser', loginFailed: 'Не удалось войти — проверьте, что backend запущен', loginSub: 'Вход через учётную запись вуза. Роль определяется автоматически.', demoAccounts: 'Демо-аккаунты',
  myAssignments: 'Мои задания', semester: 'Осенний семестр 2026', upcoming: 'Ближайшие дедлайны',
  kActive: 'Активные задания', kAwaiting: 'Ждут оценки', kFix: 'Нужно исправить', kAvg: 'Средний балл',
  kActiveHint: 'срок ещё не прошёл', kAwaitingHint: 'проверено, ждут преподавателя', kFixHint: 'ошибка сборки или лимит', kAvgHint: 'по {n} оценённым работам',
  byCourse: 'По предметам', byDeadline: 'По сроку', all: 'Все', search: 'Поиск по заданиям',
  fTodo: 'Нужно сдать', fChecking: 'На проверке', fErrors: 'С ошибками', fGraded: 'Оценено',
  assignment: 'Задание', course: 'Предмет', deadline: 'Срок сдачи', status: 'Статус', group: 'Группа', groups: 'Группы',
  m1: 'Модуль 1 · до РК1', m2: 'Модуль 2 · до РК2', final: 'Итоговый проект',
  lab: 'Лабораторная', project: 'Проект', quiz: 'Итоговое',
  s_not_submitted: 'Не сдано', s_checking: 'Проверяется', s_build_error: 'Ошибка сборки', s_timeout: 'Превышено время', s_awaiting: 'Ждёт оценки', s_graded: 'Оценено', s_overdue: 'Просрочено',
  tests: 'тестов', testsCap: 'Тесты', in: 'через', today: 'сегодня', tomorrow: 'завтра', daysLeft: 'через {n} дн.', hoursLeft: 'через {n} ч', passed: 'прошёл',
  progress: 'Прогресс', doneOf: '{a} из {b} оценено', teacherLabel: 'Преподаватель', noItems: 'Нет заданий по выбранным фильтрам',
  description: 'Описание задания', requirements: 'Требования к проекту', platform: 'Платформа', build: 'Сборка', run: 'Запуск', format: 'Формат',
  conditions: 'Условия проверки', timeLimit: 'Время выполнения', memory: 'Память', cpu: 'Процессор', network: 'Доступ в сеть', off: 'отключён', on: 'включён',
  sandboxNote: 'Проект запускается в отдельном изолированном контейнере. При превышении лимитов проверка останавливается.',
  history: 'История попыток', attempt: 'Попытка', attemptsUsed: 'Использовано попыток: {a} из {b}', noAttempts: 'Попыток ещё не было',
  sendNew: 'Отправить новую версию', zip: 'ZIP-архив', repo: 'Ссылка на репозиторий', dropHere: 'Перетащите архив сюда или выберите файл', dropHint: 'до 50 МБ · node_modules и target добавлять не нужно',
  readyToSend: 'готов к отправке', versionComment: 'Комментарий к версии (необязательно)', sendToCheck: 'Отправить на проверку', checkTakes: 'Проверка обычно занимает 1–3 минуты',
  limitReached: 'Лимит попыток исчерпан', stillChecking: 'Предыдущая попытка ещё проверяется',
  checkProgress: 'Ход проверки', reportTitle: 'Отчёт о проверке · попытка #{n}', queuePos: 'В очереди: позиция {n}',
  st_queued: 'Очередь', st_prepare: 'Окружение', st_build: 'Сборка', st_run: 'Запуск', st_test: 'Тесты', st_metrics: 'Метрики', st_report: 'Отчёт',
  liveNote: 'Страница обновляется автоматически — можно закрыть её, результат сохранится.',
  success: 'Успешно', failed: 'Ошибка', notRun: 'Не запускалось', sec: 'с', mb: 'МБ', limit: 'лимит', withoutErrors: 'без ошибок', port: 'порт',
  testsPassed: 'Тесты · пройдено {a} из {b}', failedOnly: 'Не пройдены', expected: 'Ожидалось', actual: 'Получено',
  perf: 'Производительность', limitsOk: 'Лимиты не превышены', limitsBad: 'Превышен лимит', testTime: 'Время выполнения тестов', peakMem: 'Пиковая память', avgCpu: 'Средняя загрузка CPU',
  logs: 'Логи выполнения', show: 'Показать', hide: 'Скрыть', lines: 'строк',
  teacherGrade: 'Оценка преподавателя', notGraded: 'Работа ещё не оценена. Преподаватель увидит отчёт и поставит оценку.', sendFixed: 'Отправить исправленную версию',
  buildFailed: 'Сборка завершилась с ошибкой', buildFailedHint: 'Тесты не запускались. Исправьте ошибку и отправьте новую версию.',
  vsPrev: 'По сравнению с попыткой #{n}', grading: 'Оценивание', score: 'Оценка', comment: 'Комментарий студенту', save: 'Сохранить оценку', saveNext: 'Сохранить и к следующей', saved: 'Сохранено',
  nextInQueue: 'Следующая в очереди', queueEmpty: 'Очередь пуста — все работы оценены',
  hello: 'Добрый день, {name}', helloMorning: 'Доброе утро, {name}', helloEvening: 'Добрый вечер, {name}', allCourses: 'Все предметы', allGroups: 'Все группы', stream: 'Поток',
  tAwaiting: 'Ждут оценки', tChecks: 'Проверок за 7 дней', tErrors: 'Ошибки сборки и лимиты', tAvg: 'Средний результат тестов',
  tAwaitingHint: 'старые — сверху', tErrorsHint: 'по последним попыткам', tAvgHint: 'по успешным проверкам',
  gradeQueue: 'Очередь на оценку', recent: 'Последние отправки', submitted: 'Сдали', newAssignment: 'Новое задание', gradebook: 'Журнал', openGradebook: 'Открыть журнал',
  submissions: 'Отправки', export: 'Экспорт оценок (CSV)', allStudents: 'Все', notSubmitted: 'Не сдали', withErrors: 'С ошибками',
  studentCol: 'Студент', attemptCol: 'Попытка', timeCol: 'Время', memCol: 'Память', scoreCol: 'Оценка', searchStudent: 'Поиск по студенту',
  avgTestsByLast: 'по последним попыткам', notYet: 'ещё не отправили', limitsShort: 'лимиты',
  gbTitle: 'Журнал · {course}', avg: 'Средний', legend: 'Обозначения',
  chooseCourse: 'Выберите предмет, чтобы открыть журнал',
  naTitle: 'Новое задание', naSub: 'Задание появится у выбранных групп сразу после публикации', basics: 'Основное', titleL: 'Название', block: 'Модуль / блок', type: 'Тип',
  env: 'Окружение и команды', image: 'Docker-образ', testCmd: 'Тесты', autotests: 'Автотесты (по одному на строку)', limits: 'Лимиты', attemptsMax: 'Макс. попыток',
  publish: 'Опубликовать', cancel: 'Отмена', forGroups: 'Для групп', minutes: 'мин',
  back: 'Назад', open: 'Открыть', loading: 'Загрузка…', lang: 'English',
  themeMode: 'Тема', light: 'Светлая', dark: 'Тёмная', accent: 'Цвет', blue: 'Синий', red: 'Красный',
  studentsN: 'студентов', activeN: 'активных', awaitingN: 'ждут оценки', nextDl: 'Ближайший срок', noDeadlines: 'Нет активных сроков', courseOverview: 'Мои предметы', assignmentsN: 'заданий', groupsN: 'групп',
  needsAttention: 'Требуют внимания', retryHint: 'Студенты с ошибкой сборки или превышением лимитов',
};

const en: Dict = {
  appSub: 'Project checking', home: 'Home', myCourses: 'My courses', reports: 'Reports', logout: 'Log out',
  student: 'Student', teacher: 'Instructor', admin: 'Administrator',
  loginTitle: 'Sign in to Tekser', loginFailed: 'Sign-in failed — check that the backend is running', loginSub: 'Sign in with your university account. Your role is detected automatically.', demoAccounts: 'Demo accounts',
  myAssignments: 'My assignments', semester: 'Fall semester 2026', upcoming: 'Upcoming deadlines',
  kActive: 'Active assignments', kAwaiting: 'Awaiting grade', kFix: 'Needs a fix', kAvg: 'Average score',
  kActiveHint: 'deadline not passed', kAwaitingHint: 'checked, waiting for instructor', kFixHint: 'build error or limit exceeded', kAvgHint: 'across {n} graded works',
  byCourse: 'By course', byDeadline: 'By deadline', all: 'All', search: 'Search assignments',
  fTodo: 'To submit', fChecking: 'Being checked', fErrors: 'With errors', fGraded: 'Graded',
  assignment: 'Assignment', course: 'Course', deadline: 'Deadline', status: 'Status', group: 'Group', groups: 'Groups',
  m1: 'Module 1 · before RK1', m2: 'Module 2 · before RK2', final: 'Final project',
  lab: 'Lab', project: 'Project', quiz: 'Final task',
  s_not_submitted: 'Not submitted', s_checking: 'Checking', s_build_error: 'Build error', s_timeout: 'Time limit', s_awaiting: 'Awaiting grade', s_graded: 'Graded', s_overdue: 'Overdue',
  tests: 'tests', testsCap: 'Tests', in: 'in', today: 'today', tomorrow: 'tomorrow', daysLeft: 'in {n} days', hoursLeft: 'in {n} h', passed: 'passed',
  progress: 'Progress', doneOf: '{a} of {b} graded', teacherLabel: 'Instructor', noItems: 'No assignments match the filters',
  description: 'Description', requirements: 'Project requirements', platform: 'Platform', build: 'Build', run: 'Run', format: 'Format',
  conditions: 'Check conditions', timeLimit: 'Execution time', memory: 'Memory', cpu: 'CPU', network: 'Network access', off: 'disabled', on: 'enabled',
  sandboxNote: 'The project runs in a separate isolated container. The check stops if limits are exceeded.',
  history: 'Attempt history', attempt: 'Attempt', attemptsUsed: 'Attempts used: {a} of {b}', noAttempts: 'No attempts yet',
  sendNew: 'Submit a new version', zip: 'ZIP archive', repo: 'Repository link', dropHere: 'Drop an archive here or choose a file', dropHint: 'up to 50 MB · no node_modules or target folders',
  readyToSend: 'ready to submit', versionComment: 'Version comment (optional)', sendToCheck: 'Submit for checking', checkTakes: 'A check usually takes 1–3 minutes',
  limitReached: 'Attempt limit reached', stillChecking: 'The previous attempt is still being checked',
  checkProgress: 'Check progress', reportTitle: 'Check report · attempt #{n}', queuePos: 'In queue: position {n}',
  st_queued: 'Queue', st_prepare: 'Environment', st_build: 'Build', st_run: 'Run', st_test: 'Tests', st_metrics: 'Metrics', st_report: 'Report',
  liveNote: 'This page updates automatically — you can close it, the result will be saved.',
  success: 'Success', failed: 'Failed', notRun: 'Not run', sec: 's', mb: 'MB', limit: 'limit', withoutErrors: 'no errors', port: 'port',
  testsPassed: 'Tests · {a} of {b} passed', failedOnly: 'Failed', expected: 'Expected', actual: 'Actual',
  perf: 'Performance', limitsOk: 'Within limits', limitsBad: 'Limit exceeded', testTime: 'Test execution time', peakMem: 'Peak memory', avgCpu: 'Average CPU load',
  logs: 'Execution logs', show: 'Show', hide: 'Hide', lines: 'lines',
  teacherGrade: 'Instructor grade', notGraded: 'Not graded yet. The instructor will review the report and grade it.', sendFixed: 'Submit a fixed version',
  buildFailed: 'Build failed', buildFailedHint: 'Tests were not run. Fix the error and submit a new version.',
  vsPrev: 'Compared with attempt #{n}', grading: 'Grading', score: 'Score', comment: 'Comment to the student', save: 'Save grade', saveNext: 'Save & next', saved: 'Saved',
  nextInQueue: 'Next in queue', queueEmpty: 'Queue is empty — everything is graded',
  hello: 'Good afternoon, {name}', helloMorning: 'Good morning, {name}', helloEvening: 'Good evening, {name}', allCourses: 'All courses', allGroups: 'All groups', stream: 'Stream',
  tAwaiting: 'Awaiting grade', tChecks: 'Checks in 7 days', tErrors: 'Build errors & limits', tAvg: 'Average test result',
  tAwaitingHint: 'oldest first', tErrorsHint: 'by latest attempts', tAvgHint: 'over successful checks',
  gradeQueue: 'Grading queue', recent: 'Recent submissions', submitted: 'Submitted', newAssignment: 'New assignment', gradebook: 'Gradebook', openGradebook: 'Open gradebook',
  submissions: 'Submissions', export: 'Export grades (CSV)', allStudents: 'All', notSubmitted: 'Not submitted', withErrors: 'With errors',
  studentCol: 'Student', attemptCol: 'Attempt', timeCol: 'Time', memCol: 'Memory', scoreCol: 'Score', searchStudent: 'Search student',
  avgTestsByLast: 'by latest attempts', notYet: 'have not submitted', limitsShort: 'limits',
  gbTitle: 'Gradebook · {course}', avg: 'Average', legend: 'Legend',
  chooseCourse: 'Choose a course to open its gradebook',
  naTitle: 'New assignment', naSub: 'Selected groups will see it right after publishing', basics: 'Basics', titleL: 'Title', block: 'Module / block', type: 'Type',
  env: 'Environment & commands', image: 'Docker image', testCmd: 'Tests', autotests: 'Autotests (one per line)', limits: 'Limits', attemptsMax: 'Max attempts',
  publish: 'Publish', cancel: 'Cancel', forGroups: 'For groups', minutes: 'min',
  back: 'Back', open: 'Open', loading: 'Loading…', lang: 'Русский',
  themeMode: 'Theme', light: 'Light', dark: 'Dark', accent: 'Colour', blue: 'Blue', red: 'Red',
  studentsN: 'students', activeN: 'active', awaitingN: 'to grade', nextDl: 'Next deadline', noDeadlines: 'No active deadlines', courseOverview: 'My courses', assignmentsN: 'assignments', groupsN: 'groups',
  needsAttention: 'Needs attention', retryHint: 'Students with build errors or exceeded limits',
};

const dicts = { ru, en };
type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: string, vars?: Record<string, string | number>) => string; tr: (o?: { ru: string; en: string } | null) => string };
const I18n = createContext<Ctx>(null!);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('lang') as Lang) || 'ru');
  const setLang = (l: Lang) => { localStorage.setItem('lang', l); document.documentElement.lang = l; setLangState(l); };
  const t = (k: string, vars?: Record<string, string | number>) => {
    let s = dicts[lang][k] ?? k;
    if (vars) for (const [key, v] of Object.entries(vars)) s = s.replace(`{${key}}`, String(v));
    return s;
  };
  const tr = (o?: { ru: string; en: string } | null) => (o ? o[lang] || o.ru : '');
  return <I18n.Provider value={{ lang, setLang, t, tr }}>{children}</I18n.Provider>;
}
export const useI18n = () => useContext(I18n);
