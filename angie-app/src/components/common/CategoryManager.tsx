import { useState } from 'react';
import { Check, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { addCategory, removeCategory, renameCategory } from '@/lib/categories';
import { cn } from '@/lib/utils';

interface CategoryManagerProps {
  /** 卡片标题，比如「待办分类」 */
  title: string;
  /** 一句话说明 */
  hint?: string;
  categories: string[];
  /** 删除某分类后，原来的条目归到这里 */
  fallback: string;
  onAdd: (name: string) => void;
  onRename: (from: string, to: string) => void;
  onRemove: (name: string) => void;
  /** 可选：恢复默认清单 */
  onReset?: () => void;
}

/**
 * 分类清单的增删改面板。
 * 校验都在这里做（重名、空名、数量上限），页面只负责把结果写进存档、
 * 顺手把已有条目迁移到新名字或 fallback 上。
 */
export default function CategoryManager({
  title,
  hint,
  categories,
  fallback,
  onAdd,
  onRename,
  onRemove,
  onReset,
}: CategoryManagerProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const submitAdd = () => {
    const result = addCategory(categories, draft);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError('');
    onAdd(result.list[result.list.length - 1]);
    setDraft('');
  };

  const submitRename = (from: string) => {
    const result = renameCategory(categories, from, renameDraft);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError('');
    if (renameDraft.trim() !== from) onRename(from, renameDraft.trim());
    setEditing(null);
    setRenameDraft('');
  };

  const submitRemove = (name: string) => {
    const result = removeCategory(categories, name);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError('');
    onRemove(name);
    if (editing === name) setEditing(null);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[12px] font-semibold text-[var(--notes-text)]">{title}</p>
        {onReset ? (
          <button
            type="button"
            onClick={() => {
              setError('');
              setEditing(null);
              onReset();
            }}
            className="inline-flex items-center gap-0.5 text-[11px] text-[var(--notes-text-2)] hover:text-[var(--notes-blue)]"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            恢复默认
          </button>
        ) : null}
      </div>
      {hint ? <p className="text-[11px] leading-relaxed text-[var(--notes-text-2)]">{hint}</p> : null}

      <ul className="divide-y divide-[var(--notes-sep)]">
        {categories.map((name) => (
          <li key={name} className="flex items-center gap-2 py-1.5">
            {editing === name ? (
              <>
                <Input
                  value={renameDraft}
                  onChange={(e) => {
                    setRenameDraft(e.target.value);
                    setError('');
                  }}
                  aria-label={`改名 ${name}`}
                  className="h-8 flex-1 text-[13px]"
                />
                <button
                  type="button"
                  aria-label={`保存改名 ${name}`}
                  onClick={() => submitRename(name)}
                  className="rounded p-1 text-[var(--notes-blue)] hover:bg-[var(--notes-hover)]"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
                <button
                  type="button"
                  aria-label={`取消改名 ${name}`}
                  onClick={() => {
                    setEditing(null);
                    setError('');
                  }}
                  className="rounded p-1 text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
              </>
            ) : (
              <>
                <span className="flex-1 truncate text-[13px] text-[var(--notes-text)]">{name}</span>
                <button
                  type="button"
                  aria-label={`重命名分类 ${name}`}
                  onClick={() => {
                    setEditing(name);
                    setRenameDraft(name);
                    setError('');
                  }}
                  className="rounded p-1 text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)] hover:text-[var(--notes-text)]"
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  aria-label={`删除分类 ${name}`}
                  onClick={() => submitRemove(name)}
                  className="rounded p-1 text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)] hover:text-[#C0392B]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>

      <form
        aria-label={`新增分类（${title}）`}
        className="flex items-center gap-2"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submitAdd();
        }}
      >
        <Input
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError('');
          }}
          placeholder="新分类名字"
          aria-label={`新分类名字（${title}）`}
          className="h-8 flex-1 text-[13px]"
        />
        <Button type="submit" size="sm" variant="outline" className="h-8 gap-1" disabled={!draft.trim()}>
          <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
          添加
        </Button>
      </form>

      {error ? (
        <p role="alert" className={cn('text-[11px] text-[#C0392B]')}>
          {error}
        </p>
      ) : (
        <p className="text-[11px] text-[var(--notes-text-2)]">
          删掉分类时，原来的记录会归到「{fallback}」。
        </p>
      )}
    </div>
  );
}
