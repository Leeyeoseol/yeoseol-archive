"use client";

import { FormEvent, useEffect, useState } from "react";
import { KeyRound, LogOut } from "lucide-react";
import { AdminRecordEditor } from "@/components/admin-record-editor";
import type { ArchiveRecord } from "@/lib/record-types";

const authStorageKey = "record-archive-admin-auth-v1";
const attemptsStorageKey = "record-archive-admin-attempts-v1";
const maxAttempts = 5;
const lockoutDuration = 5 * 60 * 1000;
const expectedHash = (process.env.NEXT_PUBLIC_ADMIN_PASSWORD_HASH ?? "").trim().toLowerCase();

type AttemptState = {
  count: number;
  firstFailureAt: number;
  lockedUntil: number;
};

function isAttemptState(value: unknown): value is AttemptState {
  if (typeof value !== "object" || value === null) return false;
  const state = value as Record<string, unknown>;
  return (
    Number.isInteger(state.count) &&
    typeof state.firstFailureAt === "number" &&
    Number.isFinite(state.firstFailureAt) &&
    typeof state.lockedUntil === "number" &&
    Number.isFinite(state.lockedUntil)
  );
}

function readAttempts(): AttemptState {
  const saved = localStorage.getItem(attemptsStorageKey);
  if (!saved) return { count: 0, firstFailureAt: 0, lockedUntil: 0 };
  const parsed: unknown = JSON.parse(saved);
  if (!isAttemptState(parsed)) {
    throw new Error("로그인 제한 정보를 읽을 수 없습니다. 사이트 데이터 초기화 후 다시 시도해 주세요.");
  }
  return parsed;
}

function hashToHex(digest: ArrayBuffer) {
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "인증을 처리하지 못했습니다.";
}

export function AdminPasswordGate({ records }: { records: ArchiveRecord[] }) {
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [lockedUntil, setLockedUntil] = useState(0);
  const [lockSeconds, setLockSeconds] = useState(0);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setAuthenticated(sessionStorage.getItem(authStorageKey) === "1");
        const attempts = readAttempts();
        if (attempts.lockedUntil > Date.now()) {
          setLockedUntil(attempts.lockedUntil);
        } else if (attempts.lockedUntil) {
          localStorage.removeItem(attemptsStorageKey);
        }
      } catch (error) {
        setStatus(errorMessage(error));
      } finally {
        setReady(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!lockedUntil) return;
    const updateCountdown = () => {
      const remaining = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setLockSeconds(remaining);
      if (remaining === 0) {
        setLockedUntil(0);
        try {
          localStorage.removeItem(attemptsStorageKey);
          setStatus("");
        } catch (error) {
          setStatus(errorMessage(error));
        }
      }
    };
    const initialUpdate = window.setTimeout(updateCountdown, 0);
    const timer = window.setInterval(updateCountdown, 1000);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(timer);
    };
  }, [lockedUntil]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");

    if (!/^[a-f0-9]{64}$/.test(expectedHash)) {
      setStatus("관리자 비밀번호 해시가 설정되지 않았거나 형식이 올바르지 않습니다.");
      return;
    }
    if (!window.isSecureContext || !crypto.subtle) {
      setStatus("보안 연결(HTTPS)에서만 비밀번호 인증을 사용할 수 있습니다.");
      return;
    }

    setVerifying(true);
    try {
      const attempts = readAttempts();
      const now = Date.now();
      if (attempts.lockedUntil > now) {
        setLockedUntil(attempts.lockedUntil);
        setStatus("로그인 시도가 잠겼습니다. 잠시 후 다시 시도해 주세요.");
        return;
      }

      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
      const passwordMatches = constantTimeEqual(hashToHex(digest), expectedHash);
      setPassword("");

      if (passwordMatches) {
        localStorage.removeItem(attemptsStorageKey);
        sessionStorage.setItem(authStorageKey, "1");
        setAuthenticated(true);
        return;
      }

      const firstFailureAt =
        attempts.count > 0 && now - attempts.firstFailureAt < lockoutDuration
          ? attempts.firstFailureAt
          : now;
      const count = attempts.count > 0 && firstFailureAt === attempts.firstFailureAt
        ? attempts.count + 1
        : 1;
      const nextState: AttemptState = {
        count,
        firstFailureAt,
        lockedUntil: count >= maxAttempts ? now + lockoutDuration : 0,
      };
      localStorage.setItem(attemptsStorageKey, JSON.stringify(nextState));
      if (nextState.lockedUntil) {
        setLockedUntil(nextState.lockedUntil);
        setStatus("비밀번호 입력에 5회 실패해 5분 동안 잠겼습니다.");
      } else {
        setStatus(`비밀번호가 올바르지 않습니다. (${count}/${maxAttempts})`);
      }
    } catch (error) {
      setStatus(errorMessage(error));
    } finally {
      setVerifying(false);
    }
  }

  function signOut() {
    try {
      sessionStorage.removeItem(authStorageKey);
      setAuthenticated(false);
      setPassword("");
      setStatus("");
    } catch (error) {
      setStatus(errorMessage(error));
    }
  }

  if (!ready) {
    return <p className="muted" role="status">인증 상태를 확인하고 있습니다…</p>;
  }

  if (authenticated) {
    return (
      <>
        <div className="admin-auth-status">
          <span>관리자 인증됨</span>
          <button type="button" className="text-button" onClick={signOut}>
            <LogOut size={14} /> 로그아웃
          </button>
        </div>
        {status && <p className="form-error" role="alert">{status}</p>}
        <AdminRecordEditor records={records} />
      </>
    );
  }

  return (
    <div className="admin-auth-card">
      <p>관리자 비밀번호를 입력해 주세요.</p>
      <form className="admin-password-form" onSubmit={signIn}>
        <label className="sr-only" htmlFor="admin-password">관리자 비밀번호</label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={verifying || lockSeconds > 0}
          required
        />
        <button className="primary-button" type="submit" disabled={verifying || lockSeconds > 0}>
          <KeyRound size={15} />{verifying ? "확인 중…" : "로그인"}
        </button>
      </form>
      {lockSeconds > 0 && (
        <p className="form-error" role="status">
          로그인 시도가 잠겼습니다. {Math.floor(lockSeconds / 60)}:{String(lockSeconds % 60).padStart(2, "0")} 후 다시 시도해 주세요.
        </p>
      )}
      {status && <p className="form-error" role="alert">{status}</p>}
    </div>
  );
}
