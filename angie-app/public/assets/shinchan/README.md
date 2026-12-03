# 小新素材放这里

把图片放进这个目录，文件名照下面来（PNG，透明底最好，正方形或竖版都行，建议 240×240 以上）：

| 文件名 | 对应状态 | 建议画面 |
| --- | --- | --- |
| `idle.png` | 待机 | 小新挥手打招呼 |
| `focusing.png` | 专注中 | 小新坐在书桌前陪读 |
| `paused.png` | 暂停 | 小新歪着头催你继续 |
| `break.png` | 休息中 | 小新吃巧克力小熊饼干 |
| `celebrate.png` | 完成番茄 | 小新举起双手欢呼 |

## 怎么启用真图

打开 `src/pages/FocusPage/components/ShinchanCompanion.tsx`，把文件顶部的
`SHINCHAN_ASSETS` 里对应那一行的注释去掉，例如：

```ts
export const SHINCHAN_ASSETS: Partial<Record<ShinchanState, { src: string; alt: string }>> = {
  focusing: { src: '/assets/shinchan/focusing.png', alt: '小新坐在书桌前陪读' },
};
```

只填哪几个状态都行：填了的用真图，没填的继续用内置 SVG 占位，不影响计时和统计。

路径就是 `/assets/shinchan/xxx.png`（Vite 的 `public/` 目录在构建后直接映射到网站根目录）。
