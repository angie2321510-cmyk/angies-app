import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/auth/auth-context';

/** 未登录一律弹回登录页；登录后渲染实际页面 */
export default function RequireAuth() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
