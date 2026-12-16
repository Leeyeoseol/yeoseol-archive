"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

export function ArticleShare({ title }: { title: string }) {
  const [message, setMessage] = useState("");

  async function shareArticle() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        setMessage("공유 창을 열었습니다.");
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("링크를 복사했습니다.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setMessage("링크를 공유하지 못했습니다.");
    }
  }

  return (
    <div className="article-share">
      <button type="button" onClick={() => void shareArticle()} aria-label="이 글 공유">
        <Share2 size={19} aria-hidden="true" />
      </button>
      {message && <span role="status">{message}</span>}
    </div>
  );
}
