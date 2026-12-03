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

const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(2, '用户名至少 2 位')
      .max(16, '用户名最多 16 位'),
    password: z.string().min(6, '密码至少 6 位'),
    confirm: z.string().min(6, '再输一次密码'),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: '两次输入的密码不一样',
  });

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const {
    register: field,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', password: '', confirm: '' },
  });

  const onSubmit = (values: RegisterValues) => {
    const result = register(values.username, values.password);
    if (!result.ok || !result.user) {
      const message = result.error ?? '注册失败，换个用户名试试';
      setError('username', { message });
      toast.error(message);
      return;
    }
    toast.success(`账号已建好，欢迎你，${result.user.username}`);
    navigate('/', { replace: true });
  };

  return (
    <AuthCard
      title="注册"
      subtitle="只在这台电脑上建号，之前的数据会自动归到你名下。"
      footer={
        <>
          已经有账号？
          <Link to="/login" className="ml-1 text-[var(--notes-blue)] hover:underline">
            去登录
          </Link>
        </>
      }
    >
      <form
        aria-label="注册"
        className="space-y-4"
        onSubmit={(e) => {
          void handleSubmit(onSubmit)(e);
        }}
        noValidate
      >
        <div className="space-y-1.5">
          <Label htmlFor="register-username" className="text-[12px]">
            用户名
          </Label>
          <Input
            id="register-username"
            autoComplete="username"
            placeholder="2–16 位，不能和已有账号重名"
            aria-invalid={Boolean(errors.username)}
            className="h-10 text-sm"
            {...field('username')}
          />
          {errors.username ? (
            <p className="text-[11px] text-[var(--destructive)]">{errors.username.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-password" className="text-[12px]">
            密码
          </Label>
          <Input
            id="register-password"
            type="password"
            autoComplete="new-password"
            placeholder="至少 6 位"
            aria-invalid={Boolean(errors.password)}
            className="h-10 text-sm"
            {...field('password')}
          />
          {errors.password ? (
            <p className="text-[11px] text-[var(--destructive)]">{errors.password.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-confirm" className="text-[12px]">
            再输一次密码
          </Label>
          <Input
            id="register-confirm"
            type="password"
            autoComplete="new-password"
            placeholder="两次要一样"
            aria-invalid={Boolean(errors.confirm)}
            className="h-10 text-sm"
            {...field('confirm')}
          />
          {errors.confirm ? (
            <p className="text-[11px] text-[var(--destructive)]">{errors.confirm.message}</p>
          ) : null}
        </div>

        <Button type="submit" className="h-10 w-full text-sm" disabled={isSubmitting}>
          注册并进入
        </Button>
      </form>
    </AuthCard>
  );
}
