// Story film, Chinese: the words drawn on screen (the captions are the narration's, audio/vo/story-zh/lines.json).
// Written for Chinese readers, not translated line by line. The paper's own text (its title, authors, the sentences it
// quotes) and the apps' and tools' names stay as they are; the recordings of Gamma are its English interface.
import type { StoryText } from './story-en';
import { storyEn } from './story-en';

export const storyZh: StoryText = {
  intro: {
    question: '移动原子，会破坏纠缠吗？',
    answer: '不会。论文指出，移动并没有明显影响纠缠和相干性。',
    placeholder: '有问题，尽管问',
    chats: ['原子输运的问题', '总结这篇 PDF', '新聊天', '解释一下图 2', '里德堡门？', '新聊天'],
    notesNav: ['阅读清单', '中性原子', '组会'], notesTitle: '中性原子', reading: '• 在读：Bluvstein 2022',
    weekdays: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'], later: '一周后',
    query: '原子输运 纠缠', results: ['14 个聊天，是哪一个？', '无结果', '这篇论文没有笔记'],
  },
  bridge: {
    labels: ['论文', '笔记', 'AI'],
    notesTitle: '原子阵列 · 笔记', notesSub: '与论文、对话相互链接', noteLine: '移动 110 µm 后，纠缠依然保持。',
    question: '图 c 和 d 说明了什么？',
    answer: ['移动原子不会破坏纠缠：', '“movement does not observably affect', 'entanglement or coherence.”'],
    chip: 'p. 2', chipNote: '点一下，回到原文',
  },
  mcpScene: {
    ...storyEn.mcpScene,
    prompt: '我的论文里，哪些用到了里德堡门？顺便看看我的笔记。',
    placeholder: '有问题，尽管问',
    status: { search: '正在搜索文献库…', papers: '正在阅读 4 篇论文…', notes: '正在阅读笔记…', done: '4 篇论文 · 3 条笔记' },
    calls: { search: 'search_library “里德堡门”', papers: 'read_page ×4', notes: 'read_block ×3' },
    answer: '你有 4 篇论文用到了里德堡门，另有 3 条笔记讨论过它们：',
    chats: ['文献库里的里德堡门', '表面码阈值', '光镊阵列装载', '拉曼脉冲校准', '阻塞半径估算'],
    newChat: '新聊天', searchChats: '搜索聊天', chatsLabel: '聊天', readOnly: 'MCP · 只读',
  },
  free: {
    running: 'Gamma 已在 localhost:9001 运行',
    badges: [{ title: '免费', sub: '下载、运行都不花钱' }, { title: '开源', sub: 'AGPL-3.0，代码在 GitHub' }, { title: '自托管', sub: '你的服务器，你的数据' }],
    repo: 'github.com/tim4431/Gamma',
    server: '你的服务器',
  },
  apps: { ...storyEn.apps, importOnly: '导入' },
  formats: [
    { kind: 'pdf', label: 'PDF' }, { kind: 'markdown', label: 'Markdown' }, { kind: 'bibtex', label: 'BibTeX' },
    { kind: 'latex', label: 'LaTeX 公式' }, { kind: 'image', label: '图片' }, { kind: 'zip', label: '.zip 备份' },
  ],
  tagline: '读懂论文，留住所学',
  url: 'gammapdf.com',
  availableOn: '支持平台',
  platforms: ['Windows', 'macOS', 'Linux'],
  repo: 'github.com/tim4431/Gamma',
  music: '音乐：《笼中鸟 Caged Wings》· HOYO-MiX',
  musicPiano: '音乐：《Minimal Piano》· leberch（Pixabay）',
  captionSpacing: 1,
};
