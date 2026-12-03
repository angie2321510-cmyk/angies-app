/**
 * 小新的素材与台词配置：只放数据和常量，不放组件（避免热更新规则报错）。
 * 图片统一放 public/assets/shinchan/，命名见该目录的 README。
 */
export type ShinchanState = 'idle' | 'focusing' | 'paused' | 'breaking' | 'celebrate';

/**
 * 素材准备好了就把对应一行取消注释，真图会替换掉内置 SVG 占位。
 * 只填一部分也行，没填的状态继续用占位。
 */
export const SHINCHAN_ASSETS: Partial<Record<ShinchanState, { src: string; alt: string }>> = {
  // idle: { src: '/assets/shinchan/idle.png', alt: '小新在打招呼' },
  // focusing: { src: '/assets/shinchan/focusing.png', alt: '小新坐在书桌前陪读' },
  // paused: { src: '/assets/shinchan/paused.png', alt: '小新歪着头催你继续' },
  // breaking: { src: '/assets/shinchan/break.png', alt: '小新在吃小熊饼干' },
  // celebrate: { src: '/assets/shinchan/celebrate.png', alt: '小新跳起来庆祝' },
};

/** 每种状态的标签和默认台词 */
export const STATE_META: Record<ShinchanState, { label: string; line: string }> = {
  idle: { label: '待机', line: '我是野原新之助，五岁！今天想学点什么呀？' },
  focusing: { label: '专注中', line: '嘿嘿，本天才陪你一起学哦' },
  paused: { label: '暂停', line: '诶——怎么停下来了？快点继续嘛' },
  breaking: { label: '休息中', line: '起来动一动啦，我吃个小熊饼干陪你' },
  celebrate: { label: '完成番茄', line: '又一个番茄！本天才给你鼓掌，啪唧啪唧' },
};

/** 专注期间轮流冒的台词，一分钟到两分钟一句 */
export const FOCUS_LINES = [
  '嘿嘿，本天才陪你一起学哦',
  '专心点，不然我告诉美伢了',
  '这页看好久咯，要不要先翻过去？',
  '嘘——动感超人在天上看着你学习',
  '再坚持一下下，学完请你吃巧克力饼干',
  '我五岁都能坐住，你也可以的',
];

export const AWAY_LINE = '想偷偷摸鱼吗？快回来！';
