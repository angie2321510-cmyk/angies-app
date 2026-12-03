import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/auth/auth-context';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import AuthCard from '@/pages/Auth/AuthCard';

const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, '用户名至少 2 位')
    .max(16, '用户名最多 16 位'),
  password: z.string().min(6, '密码至少 6 位'),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const {
    register: field,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = (values: LoginValues) => {
    const result = login(values.username, values.password);
    if (!result.ok || !result.user) {
      const message = result.error ?? '用户名或密码不正确';
      setError('password', { message });
      toast.error(message);
      return;
    }
    toast.success(`欢迎回来，${result.user.username}`);
    navigate('/', { replace: true });
  };

  return (
    <AuthCard
      title="登录"
      subtitle="数据都在本机，登录只是把你自己和这份数据对上。"
      footer={
        <>
          还没有账号？
          <Link to="/register" className="ml-1 text-[var(--notes-blue)] hover:underline">
            注册一个
          </Link>
        </>
      }
    >
      <form
        aria-label="登录"
        className="space-y-4"
        onSubmit={(e) => {
          void handleSubmit(onSubmit)(e);
        }}
        noValidate
      >
        <div className="space-y-1.5">
          <Label htmlFor="login-username" className="text-[12px]">
            用户名
          </Label>
          <Input
            id="login-username"
            autoComplete="username"
            placeholder="2–16 位"
            aria-invalid={Boolean(errors.username)}
            className="h-10 text-sm"
            {...field('username')}
          />
          {errors.username ? (
            <p className="text-[11px] text-[var(--destructive)]">{errors.username.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="login-password" className="text-[12px]">
            密码
          </Label>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="至少 6 位"
            aria-invalid={Boolean(errors.password)}
            className="h-10 text-sm"
            {...field('password')}
          />
          {errors.password ? (
            <p className="text-[11px] text-[var(--destructive)]">{errors.password.message}</p>
          ) : null}
        </div>

        <Button type="submit" className="h-10 w-full text-sm" disabled={isSubmitting}>
          登录
        </Button>
      </form>
    </AuthCard>
  );
}
