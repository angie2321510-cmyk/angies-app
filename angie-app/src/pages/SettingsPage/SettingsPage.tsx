import { useEffect, useRef, useState } from 'react';
import { BellRing, CalendarPlus, Download, LogOut, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/auth-context';
import { useAppData } from '@/store/app-data-context';
import { downloadBackup, parseImport } from '@/store/storage';
import { askNotifyPermission, notifyState } from '@/lib/notify';
import type { NotifyState } from '@/lib/notify';
import { buildIcs } from '@/lib/ics';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import type { IAppData } from '@/lib/types';

export default function SettingsPage() {
  const { data, commit } = useAppData();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<IAppData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [permission, setPermission] = useState<NotifyState>(() => notifyState());

  // 别的标签页改过权限时，切回来能同步一次
  useEffect(() => {
    const sync = () => setPermission(notifyState());
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, []);

  const handleExport = () => {
    const name = downloadBackup(data);
    toast.success(`已导出 ${name}`);
  };

  /** 导出 .ics：交给系统日历，浏览器关掉也能响 */
  const handleExportIcs = () => {
    const { text, count } = buildIcs(data.todos);
    if (count === 0) {
      toast.message('还没有未来的提醒可以导出，先去待办里设一个');
      return;
    }
    const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '待办提醒.ics';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    toast.success(`已导出 ${count} 条提醒，双击文件导入系统日历就行`);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      setPending(parseImport(text));
    } catch (err) {
      setError(err instanceof Error ? err.message : '读取失败');
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const counts = [
    ['待办', data.todos.length],
    ['课程', data.courses.length],
    ['学习计划', data.studyPlans.length],
    ['灵感', data.notes.length],
    ['账目', data.ledger.length],
    ['饮食', data.meals.length],
    ['习惯', data.habits.length],
    ['身体记录', data.bodyRecords.length],
  ] as const;

  return (
    <>
      <PageHeader title="设置" description="数据都在本机，备份是唯一的安全网" />

      <div className="mb-4">
        <SectionCard title="账号" hint="只在这台电脑上">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-foreground">
                当前登录：{user?.username ?? '—'}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                每个账号的数据分开存，退出登录不会删掉任何记录，重新登录就能看到。
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 gap-1.5"
              onClick={() => setConfirmLogout(true)}
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
              退出登录
            </Button>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="数据存放" hint="本机浏览器">
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            所有的待办、课程、灵感、账目、饮食、习惯和体重记录，都保存在这台电脑当前使用的浏览器里，不会上传到任何地方。
          </p>
          <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
            清空浏览器数据、换一个浏览器或换一台电脑，都看不到这些内容。重要的时候导出一份备份，文件会存到你的下载文件夹。
          </p>
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {counts.map(([label, value]) => (
              <div key={label} className="rounded-md bg-secondary/60 px-2 py-1.5 text-center">
                <p className="text-[10px] text-muted-foreground">{label}</p>
                <p className="text-[13px] font-medium tabular-nums text-foreground">{value}</p>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="备份与恢复" hint="JSON 文件">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" className="h-9 gap-1.5" onClick={handleExport}>
              <Download className="h-3.5 w-3.5" />
              导出备份
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 gap-1.5"
              onClick={() => inputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              导入备份
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept="application/json,.json"
              aria-label="选择备份文件"
              className="hidden"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
              }}
            />
          </div>

          <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">
            导入会用文件里的内容整体替换现在的数据，替换前会再问一次。文件名形如
            angie-backup-20261203-1900.json。
          </p>

          {error ? (
            <p role="alert" className="mt-2 rounded-md bg-warning/10 px-2.5 py-1.5 text-[11px] text-warning">
              导入失败：{error}。当前数据没有改动。
            </p>
          ) : null}
        </SectionCard>
      </div>

      <div className="mt-4">
        <SectionCard title="提醒权限" hint="浏览器通知">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[13px] font-medium text-foreground">
                <BellRing className="h-3.5 w-3.5" strokeWidth={1.7} />
                通知权限：
                <span className={permission === 'granted' ? 'text-primary' : 'text-muted-foreground'}>
                  {permission === 'granted'
                    ? '已允许'
                    : permission === 'denied'
                      ? '已被拒绝'
                      : permission === 'unsupported'
                        ? '当前环境不支持'
                        : '还没设置'}
                </span>
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {permission === 'granted'
                  ? '到点会弹系统通知，点一下就能跳到那条待办。'
                  : permission === 'denied'
                    ? '浏览器已经拒绝过通知，网页里没法再弹申请。请点地址栏左边的锁或齿轮图标 →「网站设置」→ 通知 → 允许，然后刷新页面。'
                    : permission === 'unsupported'
                      ? '这个浏览器没有通知能力，提醒只在页面打开时用页面内提示代替。'
                      : '第一次在待办里保存提醒时会问你要不要允许，不会一打开就弹。'}
              </p>
            </div>
            {permission === 'default' ? (
              <Button
                type="button"
                size="sm"
                className="h-9"
                onClick={() => {
                  void askNotifyPermission().then((next) => {
                    setPermission(next);
                    if (next === 'granted') toast.success('通知已允许');
                    else if (next === 'denied') toast.error('浏览器拒绝了通知权限');
                  });
                }}
              >
                允许通知
              </Button>
            ) : null}
          </div>

          {permission === 'denied' ? (
            <p className="mt-2 rounded-md bg-warning/10 px-2.5 py-1.5 text-[11px] text-warning">
              提醒可能无法送达：系统不会弹出通知，只会在页面里提示。
            </p>
          ) : null}

          <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">
            浏览器完全关掉的时候不会响（网页没有后台唤醒的能力）。下次打开会汇总「你有 N 条错过的提醒」，不会静默丢掉。
          </p>

          <div className="mt-3 rounded-md bg-secondary/60 p-2.5">
            <p className="text-[12px] font-medium text-foreground">想让电脑关了浏览器也提醒？</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              导出一份日历文件，双击导入 Windows「日历」（或手机日历、Outlook），到点由系统在右下角弹提醒，
              浏览器开不开都无所谓。改过提醒时间就重新导一次，旧的不受影响。
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="mt-2 h-8 gap-1.5"
              onClick={handleExportIcs}
            >
              <CalendarPlus className="h-3.5 w-3.5" strokeWidth={1.7} />
              导出到系统日历（.ics）
            </Button>
          </div>
        </SectionCard>
      </div>

      <ConfirmDialog
        open={pending !== null}
        title="用这个文件替换现有数据？"
        description={
          pending
            ? `文件里有 ${pending.todos.length} 条待办、${pending.notes.length} 条灵感、${pending.ledger.length} 条账目。现在的数据会被整体覆盖，覆盖后无法撤销。`
            : undefined
        }
        confirmLabel="覆盖导入"
        onConfirm={() => {
          const next = pending;
          setPending(null);
          if (inputRef.current) inputRef.current.value = '';
          if (next) {
            commit(() => next);
            toast.success('已导入备份');
          }
        }}
        onClose={() => {
          setPending(null);
          if (inputRef.current) inputRef.current.value = '';
        }}
      />

      <ConfirmDialog
        open={confirmLogout}
        title="退出登录？"
        description="退出后会回到登录页，数据仍然留在这台电脑上，重新登录就能看到。"
        confirmLabel="退出"
        onConfirm={() => {
          setConfirmLogout(false);
          logout();
          toast.success('已退出登录');
          navigate('/login', { replace: true });
        }}
        onClose={() => setConfirmLogout(false)}
      />
    </>
  );
}
