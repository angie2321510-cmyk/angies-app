import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PRIMARY_NAV, SETTINGS_NAV } from '@/components/nav-items';
import {
  addGroup,
  movePage,
  removeGroup,
  renameGroup,
  type SidebarGroup,
} from '@/lib/sidebar';
import { cn } from '@/lib/utils';

interface SidebarManagerProps {
  open: boolean;
  groups: SidebarGroup[];
  onChange: (next: SidebarGroup[]) => void;
  onClose: () => void;
  onReset: () => void;
}

const ALL_ITEMS = [...PRIMARY_NAV, SETTINGS_NAV];

/** 侧栏「所有文件夹」的整理面板：改名、增删文件夹、把页面挪到别的文件夹 */
export default function SidebarManager({
  open,
  groups,
  onChange,
  onClose,
  onReset,
}: SidebarManagerProps) {
  const [draftTitle, setDraftTitle] = useState<Record<string, string>>({});
  const [newTitle, setNewTitle] = useState('');
  const [error, setError] = useState('');

  const titleOf = (group: SidebarGroup) => draftTitle[group.id] ?? group.title;

  const commitRename = (group: SidebarGroup) => {
    const raw = draftTitle[group.id];
    if (raw === undefined || raw === group.title) return;
    const result = renameGroup(groups, group.id, raw);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError('');
    onChange(result.groups);
    setDraftTitle((prev) => {
      const next = { ...prev };
      delete next[group.id];
      return next;
    });
  };

  const handleAdd = () => {
    const result = addGroup(groups, newTitle);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError('');
    onChange(result.groups);
    setNewTitle('');
  };

  const handleRemove = (group: SidebarGroup) => {
    const result = removeGroup(groups, group.id);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError('');
    onChange(result.groups);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="max-h-[80vh] max-w-[520px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>整理文件夹</DialogTitle>
          <DialogDescription>
            文件夹只管把页面归类，改完立刻生效；删掉文件夹时里面的页面会挪到第一个文件夹，入口不会丢。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-[var(--notes-text)]">文件夹</p>
            <ul className="space-y-1.5">
              {groups.map((group) => (
                <li key={group.id} className="flex items-center gap-2">
                  <Input
                    value={titleOf(group)}
                    onChange={(e) => {
                      setDraftTitle((prev) => ({ ...prev, [group.id]: e.target.value }));
                      setError('');
                    }}
                    onBlur={() => commitRename(group)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitRename(group);
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    aria-label={`文件夹名 ${group.title}`}
                    className="h-8 flex-1 text-[13px]"
                  />
                  <span className="shrink-0 text-[11px] tabular-nums text-[var(--notes-text-2)]">
                    {group.paths.length} 项
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`删除文件夹 ${group.title}`}
                    className="h-8 px-2 text-[var(--notes-text-2)] hover:text-[#C0392B]"
                    onClick={() => handleRemove(group)}
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </Button>
                </li>
              ))}
            </ul>

            <form
              aria-label="新建文件夹"
              className="mt-2 flex items-center gap-2"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handleAdd();
              }}
            >
              <Input
                value={newTitle}
                onChange={(e) => {
                  setNewTitle(e.target.value);
                  setError('');
                }}
                placeholder="新文件夹名字"
                aria-label="新文件夹名字"
                className="h-8 flex-1 text-[13px]"
              />
              <Button
                type="submit"
                size="sm"
                variant="outline"
                className="h-8 gap-1"
                disabled={!newTitle.trim()}
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
                添加
              </Button>
            </form>
          </div>

          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-[var(--notes-text)]">页面放在哪</p>
            <ul className="space-y-1">
              {ALL_ITEMS.map((item) => {
                const current =
                  groups.find((group) => group.paths.includes(item.path))?.id ?? groups[0]?.id ?? '';
                return (
                  <li key={item.path} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5 text-[12px]">
                      <item.icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <select
                      value={current}
                      aria-label={`「${item.label}」所在文件夹`}
                      onChange={(e) => {
                        const result = movePage(groups, item.path, e.target.value);
                        if (result.error) {
                          setError(result.error);
                          return;
                        }
                        setError('');
                        onChange(result.groups);
                      }}
                      className="h-7 rounded-md border border-[var(--notes-sep)] bg-[var(--card)] px-1.5 text-[12px]"
                    >
                      {groups.map((group) => (
                        <option key={group.id} value={group.id}>
                          {group.title}
                        </option>
                      ))}
                    </select>
                  </li>
                );
              })}
            </ul>
          </div>

          {error ? (
            <p role="alert" className="text-[11px] text-[#C0392B]">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-between border-t border-[var(--notes-sep)] pt-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className={cn('h-8 text-[12px] text-[var(--notes-text-2)]')}
              onClick={() => {
                setDraftTitle({});
                setError('');
                onReset();
              }}
            >
              恢复默认
            </Button>
            <Button type="button" size="sm" className="h-8" onClick={onClose}>
              完成
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
