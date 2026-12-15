import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { ArchiveRecord, Category, GalleryImage, RecordFile, RecordLink } from "@/lib/record-types";

type PostRow = {
  id: string;
  title: string;
  slug: string;
  category: string;
  date: string;
  excerpt: string;
  content: string;
  thumbnail: string | null;
  tags: string[] | null;
  tech_stack: string[] | null;
  role: string | null;
  period: string | null;
  overview: string | null;
  development_process: string | null;
  result: string | null;
  links: RecordLink[] | null;
  files: RecordFile[] | null;
  gallery: GalleryImage[] | null;
};

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Supabase 설정이 없습니다. NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_ANON_KEY를 설정해 주세요.");
  }
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function mapPost(row: PostRow): ArchiveRecord {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    category: row.category as Category,
    date: row.date,
    excerpt: row.excerpt,
    content: row.content,
    thumbnail: row.thumbnail ?? undefined,
    tags: row.tags ?? [],
    techStack: row.tech_stack ?? [],
    role: row.role ?? undefined,
    period: row.period ?? undefined,
    overview: row.overview ?? undefined,
    developmentProcess: row.development_process ?? undefined,
    result: row.result ?? undefined,
    links: row.links ?? [],
    files: row.files ?? [],
    gallery: row.gallery ?? [],
  };
}

export async function getRecords(): Promise<ArchiveRecord[]> {
  const { data, error } = await getSupabaseClient()
    .from("posts")
    .select("*")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Supabase 게시글을 불러오지 못했습니다: ${error.message}`);
  return (data as PostRow[]).map(mapPost);
}

export async function getRecordBySlug(slug: string): Promise<ArchiveRecord | null> {
  const { data, error } = await getSupabaseClient()
    .from("posts")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`게시글을 불러오지 못했습니다: ${error.message}`);
  return data ? mapPost(data as PostRow) : null;
}
