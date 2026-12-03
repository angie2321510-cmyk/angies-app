import { Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import HomePage from '@/pages/HomePage/HomePage';
import TodoPage from '@/pages/TodoPage/TodoPage';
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
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="todo" element={<TodoPage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="notes" element={<NotesPage />} />
        <Route path="ledger" element={<LedgerPage />} />
        <Route path="diet" element={<DietPage />} />
        <Route path="habits" element={<HabitsPage />} />
        <Route path="body" element={<BodyPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
