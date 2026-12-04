import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './styles.css';
import { I18nProvider } from './i18n';
import { ThemeProvider } from './theme';
import { session } from './api';
import { Layout } from './components/Layout';
import Login from './pages/Login';
import StudentHome from './pages/StudentHome';
import StudentCourse from './pages/StudentCourse';
import AssignmentPage from './pages/AssignmentPage';
import SubmissionPage from './pages/SubmissionPage';
import TeacherHome from './pages/TeacherHome';
import TeacherSubmissions from './pages/TeacherSubmissions';
import Gradebook from './pages/Gradebook';
import NewAssignment from './pages/NewAssignment';

function Root() {
  const u = session.get();
  return <Navigate to={!u ? '/login' : u.role === 'student' ? '/s' : '/t'} replace />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
    <I18nProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Root />} />
          <Route path="/login" element={<Login />} />
          <Route element={<Layout />}>
            <Route path="/s" element={<StudentHome />} />
            <Route path="/s/course/:id" element={<StudentCourse />} />
            <Route path="/s/assignment/:id" element={<AssignmentPage />} />
            <Route path="/s/submission/:id" element={<SubmissionPage />} />
            <Route path="/t" element={<TeacherHome />} />
            <Route path="/t/assignment/:id" element={<TeacherSubmissions />} />
            <Route path="/t/submission/:id" element={<SubmissionPage />} />
            <Route path="/t/gradebook" element={<Gradebook />} />
            <Route path="/t/new" element={<NewAssignment />} />
          </Route>
          <Route path="*" element={<Root />} />
        </Routes>
      </BrowserRouter>
    </I18nProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
