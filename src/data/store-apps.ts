export const catalog = '/apps/';
export const developerPage = 'https://apps.apple.com/cn/developer/id1158542410';

export interface StoreApp {
  id: string;
  slug: string;
  name: string;
  summary: string;
  platforms: string;
  description: string;
  color: string;
  shots: number;
}

export const apps: StoreApp[] = [
  { id: '6766582557', slug: 'little-moments', name: '小时光', summary: '把相册里的宝宝，按月龄排好。', platforms: 'iPhone · iPad', color: '#e7efe3', shots: 3,
    description: '从生日开始，把照片和视频放回对应的成长阶段。用月龄对比看看宝宝长大了多少，也可以按笑脸、亲子或户外找回某个瞬间。' },
  { id: '6747153960', slug: 'babygotcha', name: 'BabyGotcha', summary: '记下每一餐奶，也看见每天的变化。', platforms: 'iPhone · iPad · Apple Watch', color: '#fae8d2', shots: 3,
    description: '快速记下喂奶、排便、睡眠、体重和黄疸。通过喂养间隔与时间分布了解宝宝的节奏，再用每日总结卡片和家人分享。' },
  { id: '1534480551', slug: 'greatdays', name: 'GreatDays', summary: '给每个值得期待的日子留个位置。', platforms: 'iPhone · iPad · Apple Watch', color: '#f6e3dc', shots: 3,
    description: '为生日、纪念日和下一次旅行设下倒数，或回看从某一天起已经过多久。小日 Dayo 会陪你发现里程碑，也能在桌面和手表上提醒你。' },
  { id: '1384107130', slug: 'imagegotcha', name: 'ImageGotcha', summary: '把网页上喜欢的图片收进自己的图库。', platforms: 'iPhone · iPad · Mac', color: '#dfeaf6', shots: 3,
    description: '在 Safari 打开扩展，就能筛选、预览并保存当前网页上的图片。按来源网站整理收藏，也可以用搜索找回之前存下的那一张。' },
  { id: '1513887298', slug: 'greatdays-watch', name: 'GreatDays 手表版', summary: '抬腕看看，距离那天还有多久。', platforms: 'Apple Watch', color: '#e5e3f4', shots: 6,
    description: '专为 Apple Watch 制作的独立应用。在手腕上直接添加重要日期、计算天数，并把你关心的日子放进表盘挂件。' },
  { id: '1158544571', slug: 'hanson-sticker', name: 'HansonSticker', summary: '让呲牙小人替你回一条消息。', platforms: 'iMessage', color: '#e4eaf2', shots: 1,
    description: '这个呲牙小人也住在 iMessage 里。打开贴纸包，挑一个表情发给朋友。' },
];

export const artwork = (app: StoreApp, image: string | number) =>
  `/images/app-store/${app.id}/${image}.webp`;
