export const categories = [
  "Development",
  "Design",
  "Project",
  "Study",
  "Life",
  "Activity",
  "Award",
  "ETC",
] as const;

export type Category = (typeof categories)[number];

export type RecordLink = {
  title: string;
  url: string;
};

export type RecordFile = {
  name: string;
  url: string;
};

export type GalleryImage = {
  src: string;
  alt: string;
};

export type ArchiveRecord = {
  id?: string;
  slug: string;
  title: string;
  date: string;
  category: Category;
  tags: string[];
  excerpt: string;
  content: string;
  thumbnail?: string;
  role?: string;
  techStack: string[];
  period?: string;
  overview?: string;
  developmentProcess?: string;
  result?: string;
  links: RecordLink[];
  files: RecordFile[];
  gallery: GalleryImage[];
};

export function formatDate(date: string) {
  const [year, month, day] = date.slice(0, 10).split("-");
  return `${year}.${month}.${day}`;
}

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\w가-힣 -]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
