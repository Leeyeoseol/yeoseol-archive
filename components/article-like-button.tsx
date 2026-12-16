"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type LikeState = {
  count: number;
  liked: boolean;
};

const visitorStorageKey = "record-archive-like-visitor-id";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getVisitorId() {
  const savedId = window.localStorage.getItem(visitorStorageKey);
  if (savedId && uuidPattern.test(savedId)) return savedId;

  const visitorId = crypto.randomUUID();
  window.localStorage.setItem(visitorStorageKey, visitorId);
  return visitorId;
}

function parseLikeState(value: unknown): LikeState {
  if (
    typeof value !== "object" ||
    value === null ||
    !("count" in value) ||
    !("liked" in value) ||
    typeof value.count !== "number" ||
    !Number.isSafeInteger(value.count) ||
    value.count < 0 ||
    typeof value.liked !== "boolean"
  ) {
    throw new Error("좋아요 정보를 올바르게 불러오지 못했습니다.");
  }

  return { count: value.count, liked: value.liked };
}

export function ArticleLikeButton({ postId }: { postId: string }) {
  const [visitorId, setVisitorId] = useState("");
  const [likeState, setLikeState] = useState<LikeState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadLikeState() {
      try {
        const id = getVisitorId();
        const { data, error: loadError } = await getSupabaseBrowserClient().rpc("get_post_like_state", {
          p_post_id: postId,
          p_visitor_id: id,
        });
        if (loadError) throw loadError;
        const state = parseLikeState(data);
        if (active) {
          setVisitorId(id);
          setLikeState(state);
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "좋아요 정보를 불러오지 못했습니다.");
      }
    }

    void loadLikeState();
    return () => {
      active = false;
    };
  }, [postId]);

  async function toggleLike() {
    if (!visitorId || !likeState || busy) return;
    setBusy(true);
    setError("");

    try {
      const { data, error: toggleError } = await getSupabaseBrowserClient().rpc("toggle_post_like", {
        p_post_id: postId,
        p_visitor_id: visitorId,
      });
      if (toggleError) throw toggleError;
      setLikeState(parseLikeState(data));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "좋아요를 변경하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="article-like">
      <button
        type="button"
        onClick={() => void toggleLike()}
        disabled={busy || !likeState}
        aria-label={likeState ? `좋아요 ${likeState.count}개` : "좋아요 불러오는 중"}
        aria-pressed={likeState?.liked ?? false}
        title={likeState?.liked ? "좋아요 취소" : "좋아요"}
      >
        <Heart size={20} fill={likeState?.liked ? "currentColor" : "none"} aria-hidden="true" />
      </button>
      <span>{likeState?.count ?? "—"}</span>
      {error && <span className="article-like-error" role="status">{error}</span>}
    </div>
  );
}
