import type { ReactNode } from 'react';

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

/** 登录/注册共用的居中卡片：不套主 Layout，只有一张白卡 */
export default function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--notes-editor)] px-4 py-10">
      <div className="w-full max-w-[380px]">
        <div className="mb-6 text-center">
          <div className="mb-3 flex items-center justify-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          </div>
          <p className="text-[13px] font-semibold tracking-wide text-[var(--notes-text-2)]">
            Angie 的工作与生活
          </p>
        </div>

        <div className="rounded-[14px] border border-[var(--notes-sep)] bg-[var(--card)] px-6 py-7 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
          <h1 className="text-[22px] font-bold tracking-tight text-[var(--notes-text)]">{title}</h1>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--notes-text-2)]">{subtitle}</p>
          <div className="mt-5">{children}</div>
        </div>

        <div className="mt-4 text-center text-[12px] text-[var(--notes-text-2)]">{footer}</div>

        <p className="mt-6 text-center text-[11px] leading-relaxed text-[var(--notes-text-2)]">
          账号和数据都只存在这台电脑的浏览器里，不上传、不联网。
        </p>
      </div>
    </div>
  );
}
