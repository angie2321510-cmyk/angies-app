/**
 * EXPORTS: NotifyState, notifyState, askNotifyPermission, showReminderNotification
 *
 * 浏览器通知的薄封装：所有平台差异都收敛在这里。
 * 只有页面活着的时候才可能弹通知（没有 Service Worker / 服务端推送）。
 */

export type NotifyState = 'granted' | 'denied' | 'default' | 'unsupported';

function notificationCtor(): typeof Notification | null {
  if (typeof window === 'undefined') return null;
  const ctor = (window as unknown as { Notification?: typeof Notification }).Notification;
  if (!ctor || typeof ctor.permission !== 'string') return null;
  return ctor;
}

export function notifyState(): NotifyState {
  const ctor = notificationCtor();
  if (!ctor) return 'unsupported';
  if (ctor.permission === 'granted' || ctor.permission === 'denied') {
    return ctor.permission;
  }
  return 'default';
}

/** 只能在用户主动操作（比如保存一条提醒）时调用，浏览器要求手势 */
export async function askNotifyPermission(): Promise<NotifyState> {
  const ctor = notificationCtor();
  if (!ctor) return 'unsupported';
  if (ctor.permission === 'granted' || ctor.permission === 'denied') {
    return ctor.permission;
  }
  try {
    return (await ctor.requestPermission()) as NotifyState;
  } catch {
    return 'denied';
  }
}

export interface ReminderNotice {
  todoId: string;
  reminderId: string;
  title: string;
  body: string;
}

/**
 * 弹一条提醒。返回 false 表示没弹出去（没权限 / 平台不支持），
 * 调用方要负责降级成页面内提示，不能静默吞掉。
 */
export function showReminderNotification(
  notice: ReminderNotice,
  onClick: () => void,
): boolean {
  const ctor = notificationCtor();
  if (!ctor || notifyState() !== 'granted') return false;
  try {
    const n = new ctor(notice.title, {
      body: notice.body,
      tag: notice.reminderId,
      silent: false,
    });
    n.onclick = () => {
      try {
        window.focus();
      } catch {
        // 某些环境不允许抢焦点，忽略即可
      }
      onClick();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}
