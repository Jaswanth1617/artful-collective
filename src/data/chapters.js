export const CHAPTERS = [
  {
    id: 'chapter-01',
    code: 'CHAPTER · 01',
    shortLabel: 'Chapter 01',
    title: 'Twelve Disciplines',
    subtitle: 'Core structured art and wellness disciplines taught through year-long curriculums.',
  },
  {
    id: 'chapter-02',
    code: 'CHAPTER · 02',
    shortLabel: 'Chapter 02',
    title: 'Advanced Learning Opportunities',
    subtitle: 'Specialized training bridging traditional craftsmanship with contemporary practice.',
  },
  {
    id: 'chapter-03',
    code: 'CHAPTER · 03',
    shortLabel: 'Chapter 03',
    title: 'Flagship Workshops & Events',
    subtitle: 'Immersive camps, educator intensives, public exhibitions, and community gatherings.',
  },
  {
    id: 'chapter-04',
    code: 'CHAPTER · 04',
    shortLabel: 'Chapter 04',
    title: 'Learning Pathways',
    subtitle: 'Tailored life-stage tracks for Children, Youth, and Adults.',
  },
];

export const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));

export function getChapterLabel(chapterId) {
  const ch = CHAPTER_BY_ID[chapterId];
  return ch ? `${ch.code} · ${ch.title}` : chapterId || 'Chapter';
}
