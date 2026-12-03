// EXPORTS: newId

let counter = 0;

/** 简单唯一 id：时间戳 + 自增 + 随机后缀，避免依赖 crypto 在旧环境缺失 */
export function newId(): string {
  counter += 1;
  return `${Date.now().toString(36)}-${counter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}
