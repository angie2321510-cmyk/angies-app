import { Outlet } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import AppShell from '@/components/AppShell';
import ReminderCenter from '@/components/ReminderCenter';

export const Layout = () => {
  return (
    <>
      <AppShell>
        <Outlet />
      </AppShell>
      <ReminderCenter />
      <Toaster position="bottom-right" />
    </>
  );
};
