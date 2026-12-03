import { Outlet } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import AppShell from '@/components/AppShell';

export const Layout = () => {
  return (
    <>
      <AppShell>
        <Outlet />
      </AppShell>
      <Toaster position="bottom-right" />
    </>
  );
};
