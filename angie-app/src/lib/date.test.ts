import { describe, expect, it } from 'vitest';
import {
  addDaysStr,
  diffDays,
  endOfWeekStr,
  fmtHM,
  monthGrid,
  relativeTime,
  startOfWeekStr,
  toDateStr,
  weekdayMon,
} from '@/lib/date';
import { fmtMinutes, fmtMoney, fmtPercent, fmtSignedMoney, fmtWeight } from '@/lib/format';

describe('P1 日期工具', () => {
  it('toDateStr 使用本地日期，不受 UTC 偏移影响', () => {
    expect(toDateStr(new Date(2026, 11, 3))).toBe('2026-12-03');
    // 凌晨 0 点这类边界，用 toISOString 会算成前一天
    expect(toDateStr(new Date(2026, 11, 3, 0, 30))).toBe('2026-12-03');
    expect(toDateStr(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01');
  });

  it('addDaysStr 跨月、跨年、跨闰年边界正确', () => {
    expect(addDaysStr('2026-12-03', 1)).toBe('2026-12-04');
    expect(addDaysStr('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysStr('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDaysStr('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDaysStr('2028-03-01', -1)).toBe('2028-02-29');
  });

  it('diffDays 用 a - b 计算天数差', () => {
    expect(diffDays('2026-12-05', '2026-12-03')).toBe(2);
    expect(diffDays('2026-12-03', '2026-12-05')).toBe(-2);
    expect(diffDays('2026-12-03', '2026-12-03')).toBe(0);
  });

  it('weekdayMon 周一为 1、周日为 7', () => {
    expect(weekdayMon('2026-11-30')).toBe(1);
    expect(weekdayMon('2026-12-03')).toBe(4);
    expect(weekdayMon('2026-12-06')).toBe(7);
  });

  it('本周范围为周一至周日', () => {
    expect(startOfWeekStr('2026-12-03')).toBe('2026-11-30');
    expect(endOfWeekStr('2026-12-03')).toBe('2026-12-06');
    // 周日属于同一周，不能跳到下一周
    expect(startOfWeekStr('2026-12-06')).toBe('2026-11-30');
  });

  it('monthGrid 返回 6×7 且从周一开头', () => {
    const grid = monthGrid(2026, 12);
    expect(grid).toHaveLength(6);
    expect(grid.every((row) => row.length === 7)).toBe(true);
    expect(grid[0][0]).toBe('2026-11-30');
    expect(grid[0][3]).toBe('2026-12-03');
  });

  it('fmtHM 与 relativeTime', () => {
    expect(fmtHM(480)).toBe('08:00');
    expect(fmtHM(535)).toBe('08:55');
    expect(relativeTime('2026-12-03T09:00:00', '2026-12-03')).toBe('今天');
    expect(relativeTime('2026-12-02T09:00:00', '2026-12-03')).toBe('昨天');
    expect(relativeTime('2026-11-28T09:00:00', '2026-12-03')).toBe('5 天前');
  });
});

describe('P1 格式化', () => {
  it('金额格式', () => {
    expect(fmtMoney(1234.5)).toBe('1,234.50');
    expect(fmtMoney(1200)).toBe('1,200');
    expect(fmtMoney(0)).toBe('0');
    expect(fmtSignedMoney(320)).toBe('+320');
    expect(fmtSignedMoney(-45.5)).toBe('-45.50');
    expect(fmtSignedMoney(0)).toBe('0');
  });

  it('体重、百分比、时长格式', () => {
    expect(fmtWeight(111)).toBe('111.0');
    expect(fmtPercent(0.4567)).toBe('45.7%');
    expect(fmtPercent(1)).toBe('100%');
    expect(fmtPercent(0)).toBe('0%');
    expect(fmtMinutes(45)).toBe('45 分钟');
    expect(fmtMinutes(90)).toBe('1 小时 30 分');
    expect(fmtMinutes(120)).toBe('2 小时');
    expect(fmtMinutes(null)).toBe('');
  });
});
