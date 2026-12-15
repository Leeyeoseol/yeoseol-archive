import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import {
  categories,
} from "@/lib/record-types";
import type {
  ArchiveRecord,
  Category,
  GalleryImage,
  RecordFile,
  RecordLink,
} from "@/lib/record-types";

const postsDirectory = path.join(process.cwd(), "content", "posts");

function asString(value: unknown, field: string, filename: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${filename}: "${field}" must be a non-empty string.`);
  }
  return value.trim();
}

function asStringList(value: unknown): string[] {
  if (typeof value === "string") return value ? [value] : [];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean);
}

function asRecordList<T>(
  value: unknown,
  parse: (entry: Record<string, unknown>) => T,
): T[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is Record<string, unknown> =>
      typeof entry === "object" && entry !== null && !Array.isArray(entry),
  ).map(parse);
}

function publicPath(value: unknown, field: string, filename: string): string {
  const result = asString(value, field, filename);
  if (!result.startsWith("/") || result.startsWith("//") || result.split("/").includes("..")) {
    throw new Error(`${filename}: "${field}" must be a safe path inside public/.`);
  }
  return result;
}

function parseDate(value: unknown, filename: string): string {
  const date = value instanceof Date ? value.toISOString().slice(0, 10) : asString(value, "date", filename);
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error(`${filename}: "date" must use YYYY-MM-DD.`);
  }
  return date;
}

function parseLink(value: unknown, filename: string): string {
  const link = asString(value, "links[].url", filename);
  let parsed: URL;
  try {
    parsed = new URL(link);
  } catch {
    throw new Error(`${filename}: related links must use http or https URLs.`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`${filename}: related links must use http or https URLs.`);
  }
  return link;
}

function makeExcerpt(content: string): string {
  const firstParagraph = content
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph
      .replace(/!\[[^\]]*]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/[*_`~>]/g, "")
      .replace(/\s+/g, " ")
      .trim())
    .find(Boolean);
  return (firstParagraph ?? "").slice(0, 180);
}

function parseRecord(source: string, filename: string): ArchiveRecord {
  const { data, content } = matter(source);
  const title = asString(data.title, "title", filename);
  const category = asString(data.category, "category", filename);
  if (!categories.includes(category as Category)) {
    throw new Error(`${filename}: unknown category "${category}".`);
  }

  const links: RecordLink[] = asRecordList(data.links, (entry) => ({
    title: asString(entry.title ?? entry.name, "links[].title", filename),
    url: parseLink(entry.url, filename),
  }));
  const files: RecordFile[] = asRecordList(data.files, (entry) => ({
    name: asString(entry.name, "files[].name", filename),
    url: publicPath(entry.url ?? entry.path, "files[].url", filename),
  }));
  const gallery: GalleryImage[] = Array.isArray(data.gallery)
    ? data.gallery.map((image: unknown) => {
        if (typeof image === "string") return { src: publicPath(image, "gallery[]", filename), alt: "" };
        if (typeof image !== "object" || image === null || Array.isArray(image)) {
          throw new Error(`${filename}: each gallery item must be an image path or object.`);
        }
        const entry = image as Record<string, unknown>;
        return {
          src: publicPath(entry.src ?? entry.image, "gallery[].src", filename),
          alt: typeof entry.alt === "string"
            ? entry.alt
            : typeof entry.caption === "string"
              ? entry.caption
              : "",
        };
      })
    : [];
  const excerpt = typeof data.excerpt === "string" && data.excerpt.trim()
    ? data.excerpt.trim()
    : makeExcerpt(content);

  return {
    slug: path.basename(filename, ".md"),
    title,
    date: parseDate(data.date, filename),
    category: category as Category,
    tags: asStringList(data.tags),
    excerpt,
    content: content.trim(),
    thumbnail: data.thumbnail ? publicPath(data.thumbnail, "thumbnail", filename) : undefined,
    role: typeof data.role === "string" ? data.role.trim() : undefined,
    techStack: asStringList(data.techStack),
    period: typeof data.period === "string" ? data.period.trim() : undefined,
    overview: typeof data.overview === "string" ? data.overview.trim() : undefined,
    developmentProcess: typeof data.developmentProcess === "string" ? data.developmentProcess.trim() : undefined,
    result: typeof data.result === "string" ? data.result.trim() : undefined,
    links,
    files,
    gallery,
  };
}

export async function getRecords(): Promise<ArchiveRecord[]> {
  let filenames: string[];
  try {
    filenames = await readdir(postsDirectory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }

  const markdownFiles = filenames.filter((filename) => filename.toLowerCase().endsWith(".md"));
  const records = await Promise.all(markdownFiles.map(async (filename) => {
    const source = await readFile(path.join(postsDirectory, filename), "utf8");
    try {
      return parseRecord(source, filename);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith(`${filename}:`)) throw error;
      throw new Error(`${filename}: ${error instanceof Error ? error.message : "invalid Markdown front matter"}`);
    }
  }));
  return records.sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug));
}
