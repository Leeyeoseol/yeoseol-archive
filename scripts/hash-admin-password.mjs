import { createHash } from "node:crypto";
import { stdin, stdout, stderr } from "node:process";

if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
  stderr.write("Run this command in an interactive terminal.\n");
  process.exitCode = 1;
} else {
  let password = "";
  stdout.write("관리자 비밀번호 입력 (입력 내용은 표시되지 않습니다): ");
  stdin.setRawMode(true);
  stdin.setEncoding("utf8");
  stdin.resume();

  stdin.on("data", (key) => {
    if (key === "\u0003") {
      stdin.setRawMode(false);
      stdout.write("\n취소했습니다.\n");
      process.exitCode = 130;
      stdin.pause();
      return;
    }
    if (key === "\r" || key === "\n") {
      stdin.setRawMode(false);
      stdin.pause();
      if (!password) {
        stderr.write("\n비밀번호를 입력해 주세요.\n");
        process.exitCode = 1;
        return;
      }
      const hash = createHash("sha256").update(password, "utf8").digest("hex");
      password = "";
      stdout.write(`\nSHA-256: ${hash}\n`);
      return;
    }
    if (key === "\u007f" || key === "\b") {
      password = Array.from(password).slice(0, -1).join("");
      return;
    }
    if (!/[\u0000-\u001f\u007f]/.test(key)) password += key;
  });
}
