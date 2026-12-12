import { afterEach, describe, expect, it, vi } from 'vitest';
import { askNotifyPermission, notifyState, showReminderNotification } from '@/lib/notify';

type Permission = NotificationPermission;

class FakeNotification {
  static permission: Permission = 'granted';
  static instances: FakeNotification[] = [];
  static requestPermission = vi.fn(async (): Promise<Permission> => 'granted');

  title: string;
  options?: NotificationOptions;
  onclick: (() => void) | null = null;
  closed = false;

  constructor(title: string, options?: NotificationOptions) {
    this.title = title;
    this.options = options;
    FakeNotification.instances.push(this);
  }

  close() {
    this.closed = true;
  }
}

function install(permission: Permission) {
  FakeNotification.permission = permission;
  FakeNotification.instances = [];
  FakeNotification.requestPermission.mockClear();
  vi.stubGlobal('Notification', FakeNotification);
}

describe('P7 提醒：浏览器通知封装', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('平台没有 Notification 时报告不支持', () => {
    vi.stubGlobal('Notification', undefined);
    expect(notifyState()).toBe('unsupported');
  });

  it('已授权时能弹出去，标题带上待办', () => {
    install('granted');
    const ok = showReminderNotification(
      { todoId: 't1', reminderId: 'r1', title: '该去做「买菜」了', body: '买菜' },
      () => {},
    );
    expect(ok).toBe(true);
    expect(FakeNotification.instances).toHaveLength(1);
    expect(FakeNotification.instances[0].title).toContain('买菜');
  });

  it('点通知会回调并关掉通知', () => {
    install('granted');
    // jsdom 的 window.focus 会打印 "Not implemented"，这里替换掉
    const focusSpy = vi.spyOn(window, 'focus').mockImplementation(() => {});
    const onClick = vi.fn();
    showReminderNotification({ todoId: 't1', reminderId: 'r1', title: 'A', body: 'B' }, onClick);
    const n = FakeNotification.instances[0];
    n.onclick?.();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(focusSpy).toHaveBeenCalled();
    expect(n.closed).toBe(true);
  });

  it('被拒绝时不弹，交给页面内提示兜底', () => {
    install('denied');
    const ok = showReminderNotification(
      { todoId: 't1', reminderId: 'r1', title: 'A', body: 'B' },
      () => {},
    );
    expect(ok).toBe(false);
    expect(FakeNotification.instances).toHaveLength(0);
  });

  it('默认状态会去申请授权', async () => {
    install('default');
    expect(notifyState()).toBe('default');
    await expect(askNotifyPermission()).resolves.toBe('granted');
    expect(FakeNotification.requestPermission).toHaveBeenCalledTimes(1);
  });

  it('已授权时不再重复申请', async () => {
    install('granted');
    await expect(askNotifyPermission()).resolves.toBe('granted');
    expect(FakeNotification.requestPermission).not.toHaveBeenCalled();
  });
});
