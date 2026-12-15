"use client";

import { FormEvent, useState } from "react";
import { Download, Plus } from "lucide-react";
import { categories, slugify } from "@/lib/record-types";
import type { ArchiveRecord } from "@/lib/record-types";

type RecordDraft = Omit<ArchiveRecord, "links" | "files" | "gallery"> & {
  linksText: string;
  filesText: string;
  galleryText: string;
};

const blankDraft = (): RecordDraft => ({
  slug: "",
  title: "",
  date: new Date().toISOString().slice(0, 10),
  category: "Development",
  tags: [],
  excerpt: "",
  content: "",
  techStack: [],
  linksText: "",
  filesText: "",
  galleryText: "",
});

function draftFromRecord(record: ArchiveRecord): RecordDraft {
  return {
    ...record,
    linksText: record.links.map((link) => `${link.title} | ${link.url}`).join("\n"),
    filesText: record.files.map((file) => `${file.name} | ${file.url}`).join("\n"),
    galleryText: record.gallery.map((image) => `${image.src} | ${image.alt}`).join("\n"),
  };
}

function parseRows(value: string, label: string, optionalSecond = false) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const [first, second, ...extra] = line.split("|").map((part) => part.trim());
    if (!first || (!optionalSecond && !second) || extra.length) {
      throw new Error(`${label}: 각 줄을 "이름 | 값" 형식으로 입력해 주세요.`);
    }
    return [first, second ?? ""] as const;
  });
}

function yamlString(value: string) {
  return JSON.stringify(value);
}

function yamlStringList(key: string, items: string[]) {
  return items.length
    ? [`${key}:`, ...items.map((item) => `  - ${yamlString(item)}`)]
    : [`${key}: []`];
}

function createMarkdown(draft: RecordDraft) {
  const links = parseRows(draft.linksText, "관련 링크");
  const files = parseRows(draft.filesText, "첨부 파일");
  const gallery = parseRows(draft.galleryText, "갤러리", true);

  for (const [title, url] of links) {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new Error(`"${title}" 링크는 http 또는 https 주소여야 합니다.`);
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error(`"${title}" 링크는 http 또는 https 주소여야 합니다.`);
    }
  }

  const publicFilePath = (value: string, label: string) => {
    if (!value.startsWith("/") || value.startsWith("//") || value.split("/").includes("..")) {
      throw new Error(`${label}은 public 폴더 기준 경로(/images/..., /files/...)로 입력해 주세요.`);
    }
    return value;
  };

  const tags = draft.tags.map((tag) => tag.trim()).filter(Boolean);
  const techStack = draft.techStack.map((item) => item.trim()).filter(Boolean);
  const lines = [
    `title: ${yamlString(draft.title.trim())}`,
    `date: ${yamlString(draft.date)}`,
    `category: ${yamlString(draft.category)}`,
    ...yamlStringList("tags", tags),
  ];

  const optionalStrings: Array<[string, string | undefined]> = [
    ["thumbnail", draft.thumbnail ? publicFilePath(draft.thumbnail, "대표 이미지") : undefined],
    ["excerpt", draft.excerpt],
    ["role", draft.role],
    ["period", draft.period],
    ["overview", draft.overview],
    ["developmentProcess", draft.developmentProcess],
    ["result", draft.result],
  ];
  for (const [key, value] of optionalStrings) {
    if (value?.trim()) lines.push(`${key}: ${yamlString(value.trim())}`);
  }
  if (techStack.length) lines.push(...yamlStringList("techStack", techStack));
  if (links.length) {
    lines.push("links:", ...links.flatMap(([title, url]) => [
      `  - title: ${yamlString(title)}`,
      `    url: ${yamlString(url)}`,
    ]));
  }
  if (files.length) {
    lines.push("files:", ...files.flatMap(([name, url]) => [
      `  - name: ${yamlString(name)}`,
      `    url: ${yamlString(publicFilePath(url, "첨부 파일"))}`,
    ]));
  }
  if (gallery.length) {
    lines.push("gallery:", ...gallery.flatMap(([src, alt]) => [
      `  - src: ${yamlString(publicFilePath(src, "갤러리 이미지"))}`,
      `    alt: ${yamlString(alt)}`,
    ]));
  }

  return `---\n${lines.join("\n")}\n---\n\n${draft.content.trim()}\n`;
}

export function AdminRecordEditor({ records }: { records: ArchiveRecord[] }) {
  const [draft, setDraft] = useState<RecordDraft>(blankDraft);
  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  function downloadRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const titleSlug = slugify(draft.title);
    if (!titleSlug) {
      setStatus("파일 이름을 만들 수 있도록 제목을 입력해 주세요.");
      return;
    }

    try {
      const markdown = createMarkdown(draft);
      const filename = draft.slug || `${draft.date}-${titleSlug}`;
      const blobUrl = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = blobUrl;
      anchor.download = `${filename}.md`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      const filePath = `content/posts/${filename}.md`;
      setStatus(draft.slug
        ? `${filePath} 수정본을 다운로드했습니다. 기존 파일을 교체한 뒤 Git에 커밋해 주세요.`
        : `${filePath} 파일을 다운로드했습니다. 해당 경로에 추가한 뒤 Git에 커밋해 주세요.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Markdown 파일을 만들지 못했습니다.");
    }
  }

  function startNewRecord() {
    setDraft(blankDraft());
    setSelectedSlug(null);
    setEditorOpen(true);
    setStatus("");
  }

  function editRecord(record: ArchiveRecord) {
    setDraft(draftFromRecord(record));
    setSelectedSlug(record.slug);
    setEditorOpen(true);
    setStatus("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeEditor() {
    setEditorOpen(false);
    setSelectedSlug(null);
  }

  return (
    <div className="admin-editor">
      <div className="admin-toolbar">
        <button className="primary-button new-record-button" type="button" onClick={startNewRecord}>
          <Plus size={16} />새 글 작성
        </button>
        <span className="admin-mode-note">Markdown 파일로 기록을 관리합니다</span>
      </div>
      {status && <p className="status-message" role="status">{status}</p>}

      {editorOpen && (
        <form className="record-form" onSubmit={downloadRecord}>
          <div className="admin-form-heading">
            <div>
              <p className="eyebrow">{selectedSlug ? "EDIT RECORD" : "NEW RECORD"}</p>
              <h2>{selectedSlug ? "기록 수정" : "새 기록 작성"}</h2>
            </div>
            {selectedSlug && <span className="admin-file-name">{selectedSlug}.md</span>}
          </div>
          <label>제목<input required value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
          <div className="form-grid">
            <label>날짜<input required type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} /></label>
            <label>카테고리<select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as ArchiveRecord["category"] })}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
          </div>
          <label>태그 <span className="field-hint">쉼표로 구분</span><input value={draft.tags.join(", ")} onChange={(event) => setDraft({ ...draft, tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean) })} placeholder="Frontend, React" /></label>
          <label>요약 <span className="field-hint">선택 · 비워두면 본문 첫 문단을 사용</span><input value={draft.excerpt} onChange={(event) => setDraft({ ...draft, excerpt: event.target.value })} /></label>
          <label>대표 이미지 경로 <span className="field-hint">선택 · public 폴더 기준</span><input value={draft.thumbnail ?? ""} onChange={(event) => setDraft({ ...draft, thumbnail: event.target.value })} placeholder="/images/posts/project/thumbnail.png" /></label>
          <div className="form-grid">
            <label>담당 역할 <span className="field-hint">선택</span><input value={draft.role ?? ""} onChange={(event) => setDraft({ ...draft, role: event.target.value })} placeholder="Frontend 개발" /></label>
            <label>개발 기간 <span className="field-hint">선택</span><input value={draft.period ?? ""} onChange={(event) => setDraft({ ...draft, period: event.target.value })} placeholder="2026.10 — 2026.12" /></label>
          </div>
          <label>사용 기술 <span className="field-hint">쉼표로 구분</span><input value={draft.techStack.join(", ")} onChange={(event) => setDraft({ ...draft, techStack: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} placeholder="Next.js, TypeScript" /></label>
          <label>프로젝트 소개 <span className="field-hint">선택</span><textarea rows={3} value={draft.overview ?? ""} onChange={(event) => setDraft({ ...draft, overview: event.target.value })} /></label>
          <label>개발 과정 요약 <span className="field-hint">선택 · Markdown 가능</span><textarea rows={4} value={draft.developmentProcess ?? ""} onChange={(event) => setDraft({ ...draft, developmentProcess: event.target.value })} /></label>
          <label>결과 <span className="field-hint">선택 · Markdown 가능</span><textarea rows={3} value={draft.result ?? ""} onChange={(event) => setDraft({ ...draft, result: event.target.value })} /></label>
          <label>관련 링크 <span className="field-hint">한 줄에 이름 | URL · GitHub, Demo, Figma, Velog, Portfolio, Other</span><textarea rows={3} value={draft.linksText} onChange={(event) => setDraft({ ...draft, linksText: event.target.value })} placeholder={"GitHub | https://github.com/example\nDemo | https://example.com"} /></label>
          <label>첨부 파일 <span className="field-hint">한 줄에 파일명 | public 경로</span><textarea rows={3} value={draft.filesText} onChange={(event) => setDraft({ ...draft, filesText: event.target.value })} placeholder="발표자료.pdf | /files/posts/project/presentation.pdf" /></label>
          <label>갤러리 이미지 <span className="field-hint">한 줄에 public 경로 | 설명</span><textarea rows={3} value={draft.galleryText} onChange={(event) => setDraft({ ...draft, galleryText: event.target.value })} placeholder="경로에 | 설명은 선택" /></label>
          <label>본문 <span className="field-hint">Markdown 지원 · 이미지 예: ![화면 설명](/images/posts/project/screen1.png)</span><textarea required rows={15} value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} /></label>
          <div className="form-actions">
            <button className="primary-button" type="submit">
              <Download size={16} />{selectedSlug ? "수정된 Markdown 다운로드" : "Markdown 다운로드"}
            </button>
            <button className="text-button" type="button" onClick={closeEditor}>닫기</button>
          </div>
        </form>
      )}

      <div className="admin-record-list-heading">
        <h2>기존 기록</h2>
        <span>{records.length}개</span>
      </div>
      <div className="admin-record-list">
        {records.map((record) => (
          <div className="admin-record" key={record.slug}>
            <button
              type="button"
              className={`admin-record-edit${selectedSlug === record.slug ? " is-selected" : ""}`}
              aria-pressed={selectedSlug === record.slug}
              onClick={() => editRecord(record)}
            >
              <span>{record.date} · {record.category}</span><strong>{record.title}</strong>
            </button>
            <span className="admin-file-name">{record.slug}.md</span>
          </div>
        ))}
        {!records.length && <p className="muted">아직 등록된 기록이 없습니다.</p>}
      </div>
    </div>
  );
}
