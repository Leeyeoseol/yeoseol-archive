"use client";

import Image from "next/image";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownToLine, LogOut, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { MarkdownContent } from "@/components/markdown-content";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { categories, slugify } from "@/lib/record-types";
import type { ArchiveRecord, Category, GalleryImage, RecordFile, RecordLink } from "@/lib/record-types";
import type { Session } from "@supabase/supabase-js";

type PostDraft = {
  id?: string;
  originalTitle?: string;
  title: string;
  slug: string;
  date: string;
  category: Category;
  excerpt: string;
  content: string;
  thumbnail: string;
  thumbnailName: string;
  tagsText: string;
  techStackText: string;
  role: string;
  period: string;
  linksText: string;
  files: RecordFile[];
  gallery: GalleryImage[];
};

type UploadItem = {
  id: string;
  name: string;
  state: "uploading" | "complete" | "error";
  error?: string;
};

const emptyDraft = (): PostDraft => ({
  title: "",
  slug: "",
  date: new Date().toISOString().slice(0, 10),
  category: "Development",
  excerpt: "",
  content: "",
  thumbnail: "",
  thumbnailName: "",
  tagsText: "",
  techStackText: "",
  role: "",
  period: "",
  linksText: "",
  files: [],
  gallery: [],
});

function draftFromRecord(record: ArchiveRecord): PostDraft {
  return {
    id: record.id,
    originalTitle: record.title,
    title: record.title,
    slug: record.slug,
    date: record.date,
    category: record.category,
    excerpt: record.excerpt,
    content: [
      record.content,
      record.overview && `## 프로젝트 소개\n\n${record.overview}`,
      record.developmentProcess && `## 개발 과정\n\n${record.developmentProcess}`,
      record.result && `## 결과 및 회고\n\n${record.result}`,
    ].filter(Boolean).join("\n\n"),
    thumbnail: record.thumbnail ?? "",
    thumbnailName: record.thumbnail ? "기존 대표 이미지" : "",
    tagsText: record.tags.join(", "),
    techStackText: record.techStack.join(", "),
    role: record.role ?? "",
    period: record.period ?? "",
    linksText: record.links.map((link) => `${link.title} | ${link.url}`).join("\n"),
    files: record.files,
    gallery: record.gallery,
  };
}

function parseLinks(value: string): RecordLink[] {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const [title, url, ...extra] = line.split("|").map((part) => part.trim());
    if (!title || !url || extra.length) {
      throw new Error('관련 링크는 한 줄에 "이름 | URL" 형식으로 입력해 주세요.');
    }
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new Error(`${title} 링크는 전체 URL로 입력해 주세요.`);
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error(`${title} 링크는 http 또는 https URL이어야 합니다.`);
    }
    return { title, url };
  });
}

function toPostPayload(draft: PostDraft) {
  const title = draft.title.trim();
  const slug = draft.id && title === draft.originalTitle ? draft.slug : slugify(title);
  if (!slug || !/^[a-z0-9가-힣]+(?:-[a-z0-9가-힣]+)*$/.test(slug)) {
    throw new Error("영문, 한글, 숫자가 포함된 제목을 입력해 URL을 만들 수 있게 해주세요.");
  }
  if (!title || !draft.date || !draft.excerpt.trim() || !draft.content.trim()) {
    throw new Error("제목, 날짜, 카테고리, 요약, 본문은 모두 입력해 주세요.");
  }
  return {
    title,
    slug,
    category: draft.category,
    date: draft.date,
    excerpt: draft.excerpt.trim(),
    content: draft.content.trim(),
    thumbnail: draft.thumbnail.trim() || null,
    tags: draft.tagsText.split(",").map((tag) => tag.trim()).filter(Boolean),
    tech_stack: draft.techStackText.split(",").map((item) => item.trim()).filter(Boolean),
    role: draft.role.trim() || null,
    period: draft.period.trim() || null,
    overview: null,
    development_process: null,
    result: null,
    links: parseLinks(draft.linksText),
    files: draft.files,
    gallery: draft.gallery,
  };
}

export function AdminCms() {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [records, setRecords] = useState<ArchiveRecord[]>([]);
  const [draft, setDraft] = useState<PostDraft>(emptyDraft);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [thumbnailUploadState, setThumbnailUploadState] = useState<"idle" | "uploading" | "complete" | "error">("idle");
  const [fileUploads, setFileUploads] = useState<UploadItem[]>([]);
  const [thumbnailDragging, setThumbnailDragging] = useState(false);
  const [filesDragging, setFilesDragging] = useState(false);

  const loadRecords = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const { data, error: loadError } = await supabase
      .from("posts")
      .select("*")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });
    if (loadError) throw loadError;
    setRecords((data ?? []).map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      date: row.date,
      category: row.category as Category,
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
      links: (row.links ?? []) as RecordLink[],
      files: (row.files ?? []) as RecordFile[],
      gallery: (row.gallery ?? []) as GalleryImage[],
    })));
  }, []);

  const verifyAdmin = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);
    if (!nextSession) {
      setIsAdmin(false);
      setRecords([]);
      return;
    }
    const { data, error: membershipError } = await getSupabaseBrowserClient()
      .from("admin_users")
      .select("user_id")
      .eq("user_id", nextSession.user.id)
      .maybeSingle();
    if (membershipError) throw membershipError;
    if (!data) {
      await getSupabaseBrowserClient().auth.signOut();
      setIsAdmin(false);
      setSession(null);
      setError("이 계정에는 관리자 권한이 없습니다.");
      return;
    }
    setIsAdmin(true);
    await loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    let active = true;
    let subscription: ReturnType<ReturnType<typeof getSupabaseBrowserClient>["auth"]["onAuthStateChange"]>["data"]["subscription"] | undefined;

    const initialize = async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (active) await verifyAdmin(data.session);
        const auth = supabase.auth.onAuthStateChange((_event, nextSession) => {
          window.setTimeout(() => {
            if (active) void verifyAdmin(nextSession).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "권한을 확인하지 못했습니다."));
          }, 0);
        });
        subscription = auth.data.subscription;
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Supabase에 연결하지 못했습니다.");
      } finally {
        if (active) setAuthReady(true);
      }
    };
    void initialize();
    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [verifyAdmin]);

  const preview = useMemo(() => draft.content, [draft.content]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data, error: signInError } = await getSupabaseBrowserClient().auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      setPassword("");
      await verifyAdmin(data.session);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "로그인하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const { error: signOutError } = await getSupabaseBrowserClient().auth.signOut();
      if (signOutError) throw signOutError;
      setSession(null);
      setIsAdmin(false);
      setRecords([]);
      setEditing(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "로그아웃하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  function startNewPost() {
    setDraft(emptyDraft());
    setEditing(true);
    setThumbnailUploadState("idle");
    setFileUploads([]);
    setStatus("");
    setError("");
  }

  function selectRecord(record: ArchiveRecord) {
    setDraft(draftFromRecord(record));
    setEditing(true);
    setThumbnailUploadState("idle");
    setFileUploads([]);
    setStatus("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function savePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const payload = toPostPayload(draft);
      const supabase = getSupabaseBrowserClient();
      const query = draft.id
        ? supabase.from("posts").update(payload).eq("id", draft.id)
        : supabase.from("posts").insert(payload);
      const { error: saveError } = await query;
      if (saveError) throw saveError;
      await loadRecords();
      setDraft(emptyDraft());
      setEditing(false);
      setThumbnailUploadState("idle");
      setFileUploads([]);
      setStatus(draft.id ? "기록을 수정했습니다." : "새 기록을 등록했습니다.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "기록을 저장하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(record: ArchiveRecord) {
    if (!record.id || !window.confirm(`"${record.title}" 기록을 삭제할까요? 이 작업은 되돌릴 수 없습니다.`)) return;
    setBusy(true);
    setError("");
    try {
      const { error: deleteError } = await getSupabaseBrowserClient().from("posts").delete().eq("id", record.id);
      if (deleteError) throw deleteError;
      await loadRecords();
      if (draft.id === record.id) {
        setDraft(emptyDraft());
        setEditing(false);
      }
      setStatus("기록을 삭제했습니다. Storage 파일은 다른 기록에서 함께 쓰일 수 있어 보존했습니다.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "기록을 삭제하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadAsset(file: File, bucket: "archive-images" | "archive-files") {
    const slug = (slugify(draft.slug || draft.title).replace(/[^a-z0-9_-]/g, "") || "record");
    const extension = file.name.match(/\.([a-z0-9]{1,10})$/i)?.[1].toLowerCase() ?? "bin";
    const path = `${slug}/${crypto.randomUUID()}-${extension}`;
    const supabase = getSupabaseBrowserClient();
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      console.error("Could not read Supabase auth session before Storage upload", sessionError);
      throw new Error(`로그인 세션을 확인하지 못했습니다: ${sessionError.message}`);
    }
    console.log("Supabase auth session before Storage upload", {
      sessionPresent: Boolean(session),
      accessTokenPresent: Boolean(session?.access_token),
      expiresAt: session?.expires_at ?? null,
      authorizationHeaderExpected: Boolean(session?.access_token),
    });
    if (!session?.access_token) {
      throw new Error("Supabase 로그인 세션을 찾을 수 없습니다. 로그아웃한 뒤 다시 로그인해 주세요.");
    }
    console.log({
      bucket,
      path,
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
    });
    const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, {
      contentType: file.type || undefined,
      upsert: false,
    });
    if (uploadError) {
      console.error("Supabase Storage upload failed", uploadError);
      window.alert(`업로드 실패: ${uploadError.message}\n상태 코드: ${uploadError.statusCode || "확인 불가"}`);
      throw uploadError;
    }
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }

  async function handleThumbnailUpload(file?: File) {
    if (!file) return;
    setBusy(true);
    setThumbnailUploadState("uploading");
    setError("");
    try {
      if (!file.type.startsWith("image/")) throw new Error("이미지 파일을 선택해 주세요.");
      const url = await uploadAsset(file, "archive-images");
      setDraft((current) => ({ ...current, thumbnail: url, thumbnailName: file.name }));
      setThumbnailUploadState("complete");
      setStatus("대표 이미지를 Storage에 업로드했습니다.");
    } catch (cause) {
      setThumbnailUploadState("error");
      setError(cause instanceof Error ? cause.message : "이미지를 업로드하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFileUpload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    const uploads = Array.from(files).map((file) => ({ id: crypto.randomUUID(), file }));
    setFileUploads(uploads.map(({ id, file }) => ({ id, name: file.name, state: "uploading" })));
    try {
      const results = await Promise.all(uploads.map(async ({ id, file }) => {
        try {
          const url = await uploadAsset(file, "archive-files");
          setDraft((current) => ({ ...current, files: [...current.files, { name: file.name, url }] }));
          setFileUploads((current) => current.map((item) => item.id === id ? { ...item, state: "complete" } : item));
          return true;
        } catch (cause) {
          const message = cause instanceof Error ? cause.message : "업로드하지 못했습니다.";
          setFileUploads((current) => current.map((item) => item.id === id ? { ...item, state: "error", error: message } : item));
          return false;
        }
      }));
      const completed = results.filter(Boolean).length;
      const failed = results.length - completed;
      if (completed) setStatus(`${completed}개 파일 업로드 완료`);
      if (failed) setError(`${failed}개 파일 업로드에 실패했습니다. 아래 상태를 확인해 주세요.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "첨부 파일을 업로드하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkdownImage(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      if (!file.type.startsWith("image/")) throw new Error("이미지 파일을 선택해 주세요.");
      const url = await uploadAsset(file, "archive-images");
      setDraft((current) => ({ ...current, content: `${current.content}${current.content.endsWith("\n") ? "" : "\n"}\n![${file.name}](${url})\n` }));
      setStatus("본문 이미지 URL을 삽입했습니다.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "본문 이미지를 업로드하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  if (!authReady) return <p className="muted" role="status">관리자 인증을 확인하고 있습니다…</p>;

  if (!isAdmin || !session) {
    return (
      <div className="admin-auth-card">
        <p>관리자 이메일로 로그인해 주세요.</p>
        <form className="admin-login-form" onSubmit={signIn}>
          <label>이메일<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>비밀번호<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <button className="primary-button" type="submit" disabled={busy}>로그인</button>
        </form>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div className="admin-cms">
      <div className="admin-auth-status">
        <span>{session.user.email} · 관리자</span>
        <button type="button" className="text-button" onClick={signOut} disabled={busy}><LogOut size={14} /> 로그아웃</button>
      </div>
      <div className="admin-toolbar">
        <button className="primary-button new-record-button" type="button" onClick={startNewPost} disabled={busy}><Plus size={16} />새 글 작성</button>
        <span className="admin-mode-note">Supabase에 기록을 저장합니다</span>
      </div>
      {status && <p className="status-message" role="status">{status}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {editing && (
        <form className="record-form cms-form" onSubmit={savePost}>
          <div className="admin-form-heading">
            <div><p className="eyebrow">{draft.id ? "EDIT RECORD" : "NEW RECORD"}</p><h2>{draft.id ? "기록 수정" : "새 기록 작성"}</h2></div>
            <button type="button" className="text-button" onClick={() => setEditing(false)}>닫기</button>
          </div>
          <label>제목<input required value={draft.title} onChange={(event) => setDraft((current) => {
            const title = event.target.value;
            return {
              ...current,
              title,
              slug: current.id && title.trim() === current.originalTitle ? current.slug : slugify(title),
            };
          })} /></label>
          <div className="form-grid">
            <label>날짜<input required type="date" value={draft.date} onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))} /></label>
            <label>카테고리<select required value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value as Category }))}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
          </div>
          <label>요약<input required value={draft.excerpt} onChange={(event) => setDraft((current) => ({ ...current, excerpt: event.target.value }))} placeholder="아카이브 목록에 표시할 짧은 소개" /></label>
          <div className="asset-upload-section">
            <div className="asset-upload-heading"><span>대표 이미지 <span className="field-hint">선택</span></span></div>
            <label
              className={`asset-upload-zone thumbnail-upload-zone${thumbnailDragging ? " is-dragging" : ""}${draft.thumbnail ? " has-thumbnail" : ""}`}
              onDragOver={(event) => { event.preventDefault(); setThumbnailDragging(true); }}
              onDragLeave={() => setThumbnailDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setThumbnailDragging(false);
                if (!busy) void handleThumbnailUpload(event.dataTransfer.files[0]);
              }}
            >
              <input
                id="thumbnail-upload"
                className="asset-upload-input"
                type="file"
                accept="image/*"
                disabled={busy}
                aria-label="대표 이미지 선택"
                onChange={(event) => { void handleThumbnailUpload(event.target.files?.[0]); event.currentTarget.value = ""; }}
              />
              {draft.thumbnail ? (
                <Image className="admin-thumbnail-preview" src={draft.thumbnail} alt="대표 이미지 미리보기" width={720} height={360} unoptimized />
              ) : (
                <span className="asset-upload-icon"><Upload size={20} aria-hidden="true" /></span>
              )}
              <strong>{draft.thumbnail ? "이미지를 클릭하거나 파일을 드래그해 변경" : "이미지 업로드"}</strong>
              <span>클릭 또는 파일 드래그 앤 드롭</span>
            </label>
            {draft.thumbnail && (
              <div className="asset-selected-row">
                <span className="asset-selected-name" title={draft.thumbnailName}>{draft.thumbnailName || "대표 이미지"}</span>
                <label className="asset-action-button" htmlFor="thumbnail-upload">파일 변경</label>
                <button
                  type="button"
                  className="asset-action-button asset-remove-button"
                  onClick={() => {
                    setDraft((current) => ({ ...current, thumbnail: "", thumbnailName: "" }));
                    setThumbnailUploadState("idle");
                  }}
                >
                  삭제
                </button>
              </div>
            )}
            {thumbnailUploadState !== "idle" && (
              <div className={`upload-feedback is-${thumbnailUploadState}`} role="status" aria-live="polite">
                {thumbnailUploadState === "uploading" && <progress aria-label="대표 이미지 업로드 중" />}
                <span>
                  {thumbnailUploadState === "uploading" && "이미지 업로드 중…"}
                  {thumbnailUploadState === "complete" && "업로드 완료 ✓"}
                  {thumbnailUploadState === "error" && "업로드 실패"}
                </span>
              </div>
            )}
            <label className="thumbnail-url-field">또는 이미지 URL 직접 입력
              <input
                type="url"
                value={draft.thumbnail}
                onChange={(event) => {
                  setDraft((current) => ({
                    ...current,
                    thumbnail: event.target.value,
                    thumbnailName: event.target.value ? "외부 이미지 URL" : "",
                  }));
                  setThumbnailUploadState("idle");
                }}
                placeholder="https://..."
              />
            </label>
          </div>
          <div className="markdown-editor-heading"><label htmlFor="post-content">본문 Markdown <span className="field-hint">필수 · 내용을 중심으로 기록하세요</span></label><label className="upload-inline">이미지 첨부<input type="file" accept="image/*" disabled={busy} onChange={(event) => { void handleMarkdownImage(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label></div>
          <div className="markdown-workspace">
            <textarea id="post-content" required rows={24} value={draft.content} onChange={(event) => setDraft((current) => ({ ...current, content: event.target.value }))} placeholder={"# 프로젝트 소개\n\n프로젝트를 간단히 소개합니다.\n\n## 문제 정의\n\n해결하려던 문제와 배경을 작성합니다.\n\n## 주요 기능\n\n- 기능 1\n- 기능 2\n\n## 개발 과정\n\n구현 과정과 고민한 내용을 작성합니다.\n\n## 결과 및 회고\n\n배운 점과 개선점을 작성합니다."} />
            <div className="markdown-preview" aria-label="Markdown 미리보기"><MarkdownContent content={preview || "미리보기 내용이 여기에 표시됩니다."} /></div>
          </div>
          <details className="cms-optional-fields">
            <summary>추가 정보 <span>선택 항목</span></summary>
            <div className="cms-optional-content">
              <label>기간<input value={draft.period} onChange={(event) => setDraft((current) => ({ ...current, period: event.target.value }))} placeholder="2026.01 — 2026.03" /></label>
              <label>태그 <span className="field-hint">쉼표로 구분</span><input value={draft.tagsText} onChange={(event) => setDraft((current) => ({ ...current, tagsText: event.target.value }))} placeholder="Frontend, Flutter" /></label>
              <label>기술 스택 <span className="field-hint">쉼표로 구분</span><input value={draft.techStackText} onChange={(event) => setDraft((current) => ({ ...current, techStackText: event.target.value }))} placeholder="Next.js, TypeScript" /></label>
              <label>담당 역할<input value={draft.role} onChange={(event) => setDraft((current) => ({ ...current, role: event.target.value }))} placeholder="Frontend 개발, UI 설계" /></label>
              <label>관련 링크 <span className="field-hint">한 줄에 이름 | 전체 URL</span><textarea rows={3} value={draft.linksText} onChange={(event) => setDraft((current) => ({ ...current, linksText: event.target.value }))} placeholder={"GitHub | https://github.com/...\nDemo | https://..."} /></label>
              <div className="asset-upload-section">
                <div className="asset-upload-heading"><span>첨부 파일</span></div>
                <label
                  className={`asset-upload-zone file-upload-zone${filesDragging ? " is-dragging" : ""}`}
                  onDragOver={(event) => { event.preventDefault(); setFilesDragging(true); }}
                  onDragLeave={() => setFilesDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setFilesDragging(false);
                    if (!busy) void handleFileUpload(event.dataTransfer.files);
                  }}
                >
                  <input
                    className="asset-upload-input"
                    type="file"
                    multiple
                    accept=".pdf,.ppt,.pptx,.doc,.docx,.zip,video/*"
                    disabled={busy}
                    aria-label="첨부 파일 선택"
                    onChange={(event) => { void handleFileUpload(event.target.files); event.currentTarget.value = ""; }}
                  />
                  <span className="asset-upload-icon"><Upload size={19} aria-hidden="true" /></span>
                  <strong>파일 업로드</strong>
                  <span>클릭하거나 여러 파일을 드래그 앤 드롭</span>
                </label>
                {fileUploads.filter((item) => item.state !== "complete").map((item) => (
                  <div className={`asset-upload-item is-${item.state}`} key={item.id}>
                    <span className="asset-upload-item-name" title={item.name}><ArrowDownToLine size={14} />{item.name}</span>
                    {item.state === "uploading" && <progress aria-label={`${item.name} 업로드 중`} />}
                    <span>{item.state === "uploading" ? "업로드 중…" : item.state === "complete" ? "완료 ✓" : "실패"}</span>
                    {item.error && <span className="asset-upload-item-error">{item.error}</span>}
                  </div>
                ))}
                {draft.files.map((file, index) => (
                  <div className="cms-asset-row" key={`${file.url}-${index}`}>
                    <a href={file.url} target="_blank" rel="noreferrer"><ArrowDownToLine size={13} />{file.name}</a>
                    <button
                      type="button"
                      className="text-button"
                      aria-label={`${file.name} 첨부 삭제`}
                      onClick={() => setDraft((current) => ({ ...current, files: current.files.filter((_, itemIndex) => itemIndex !== index) }))}
                    >
                      삭제
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </details>
          <div className="form-actions"><button className="primary-button" type="submit" disabled={busy}>{busy ? "저장 중…" : draft.id ? "수정 저장" : "게시하기"}</button><button type="button" className="text-button" onClick={() => setEditing(false)}>취소</button></div>
        </form>
      )}

      <div className="admin-record-list-heading"><h2>게시글</h2><span>{records.length}개</span></div>
      <div className="admin-record-list">
        {records.map((record) => (
          <div className="admin-record" key={record.id}>
            <button type="button" className="admin-record-edit" onClick={() => selectRecord(record)}>
              <span>{record.date} · {record.category}</span><strong>{record.title}</strong>
            </button>
            <div className="cms-record-actions">
              <button type="button" className="icon-button" aria-label={`${record.title} 수정`} onClick={() => selectRecord(record)}><Pencil size={15} /></button>
              <button type="button" className="icon-button delete-button" aria-label={`${record.title} 삭제`} disabled={busy} onClick={() => void deletePost(record)}><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
        {!records.length && <p className="muted">아직 등록된 게시글이 없습니다.</p>}
      </div>
    </div>
  );
}
