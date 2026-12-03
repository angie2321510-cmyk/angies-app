import { Outlet } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import AppShell from '@/components/AppShell';
import AppDataProvider from '@/store/AppDataProvider';

export const Layout = () => {
  return (
    <AppDataProvider>
      <AppShell>
        <Outlet />
      </AppShell>
      <Toaster position="bottom-right" />
    </AppDataProvider>
  );
};
