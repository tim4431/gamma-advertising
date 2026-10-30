// Notes film, Chinese: every word drawn on screen, written for Chinese readers. The apps the scenes draw keep their
// English interface, as the recordings of Gamma do; names (Notability, Obsidian, LaTeX, AGPL-3.0) stay as they are.
import type { NotesText } from './notes-en';

export const notesZh: NotesText = {
  captions: {
    scattered: '你的笔记，散落在各个 App 里',
    locked: '编辑要订阅，多设备同步也要订阅',
    markdown: '所见即所得的 Markdown 编辑',
    roundTrip: '无损导入、导出 Obsidian 和 Notion',
    ntb: '在 Notability 导出 .ntb，直接分享到 Gamma',
    asWere: '手写、文字、图片原样打开',
    keepEditing: '继续编辑：擦除、旋转图片',
    goodnotes: '也支持 GoodNotes',
    latex: 'AI 一键把手写公式转成 LaTeX',
    dictate: '动动嘴，AI 帮你改写段落',
    transcribe: '录音自动转写成笔记',
    openSource: '完全开源，自己部署',
    hostage: '笔记，再也不被付费软件绑架',
  },
  captionSpacing: 0,
  hook: { lockTags: ['订阅后才能继续编辑', '多设备同步要订阅', '数据锁在它的云上'], apps: ['手写 App', 'Markdown App', '块编辑 App'] },
  roundTrip: { vault: 'Obsidian 库', notion: 'Notion 导出', into: '导入', out: '导出', same: '完全一致 · 0 行改动' },
  openSource: {
    server: 'your-server — bash',
    running: 'Gamma 已在你的服务器上运行',
    badges: [
      { title: '开源', sub: 'AGPL-3.0，每一行代码都在 GitHub' },
      { title: '自己部署', sub: '所有设备同步，不用订阅' },
      { title: '数据归你', sub: '普通文件，想导出什么格式都行' },
    ],
    repo: 'github.com/tim4431/gamma',
    formats: '笔记想带去哪，就带去哪',
  },
  end: {
    tagline: '你的笔记，永远属于你',
    url: 'gammapdf.com',
    repo: 'github.com/tim4431/gamma',
    music: '音乐：BreakzStudios《Believer (short version)》· Pixabay',
  },
};
