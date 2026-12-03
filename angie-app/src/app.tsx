import { Routes, Route } from 'react-router-dom';
import AuthProvider from '@/auth/AuthProvider';
import RequireAuth from '@/auth/RequireAuth';
import AppDataProvider from '@/store/AppDataProvider';
import { Layout } from '@/components/Layout';
import LoginPage from '@/pages/Auth/LoginPage';
import RegisterPage from '@/pages/Auth/RegisterPage';
import HomePage from '@/pages/HomePage/HomePage';
import TodoPage from '@/pages/TodoPage/TodoPage';
import FocusPage from '@/pages/FocusPage/FocusPage';
import SchedulePage from '@/pages/SchedulePage/SchedulePage';
import NotesPage from '@/pages/NotesPage/NotesPage';
import LedgerPage from '@/pages/LedgerPage/LedgerPage';
import DietPage from '@/pages/DietPage/DietPage';
import HabitsPage from '@/pages/HabitsPage/HabitsPage';
import BodyPage from '@/pages/BodyPage/BodyPage';
import SettingsPage from '@/pages/SettingsPage/SettingsPage';
import NotFoundPage from '@/pages/NotFoundPage/NotFoundPage';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* 公开路由：不套主 Layout */}
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        {/* 其余全部要先登录；数据按当前用户加载 */}
        <Route element={<RequireAuth />}>
          <Route
            element={
              <AppDataProvider>
                <Layout />
              </AppDataProvider>
            }
          >
            <Route index element={<HomePage />} />
            <Route path="todo" element={<TodoPage />} />
            <Route path="focus" element={<FocusPage />} />
            <Route path="schedule" element={<SchedulePage />} />
            <Route path="notes" element={<NotesPage />} />
            <Route path="ledger" element={<LedgerPage />} />
            <Route path="diet" element={<DietPage />} />
            <Route path="habits" element={<HabitsPage />} />
            <Route path="body" element={<BodyPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}
