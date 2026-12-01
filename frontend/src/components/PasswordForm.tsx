/* Công dụng file: Biểu mẫu đổi mật khẩu tài khoản. */
/** Form đổi mật khẩu; báo done để kết thúc phiên sau khi máy chủ lưu thành công. */
import { useState, type FormEvent } from "react";
import { authApi } from "../api/authApi";

export function Password({ done }: { done: () => void }) {
  const [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("confirm"))
      return setMsg("Hai mật khẩu không khớp.");
    setBusy(true);
    try {
      await authApi.changePassword(
        String(f.get("current") || ""),
        String(f.get("password") || ""),
      );
      done();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="p-5 space-y-4" onSubmit={submit}>
      <label className="field">
        Mật khẩu hiện tại
        <input
          name="current"
          type="password"
          required
          autoComplete="current-password"
        />
      </label>
      <label className="field">
        Mật khẩu mới
        <input
          name="password"
          type="password"
          required
          minLength={10}
          maxLength={128}
          autoComplete="new-password"
        />
      </label>
      <label className="field">
        Nhập lại mật khẩu mới
        <input
          name="confirm"
          type="password"
          required
          autoComplete="new-password"
        />
      </label>
      <p className="muted">Đổi mật khẩu sẽ kết thúc mọi phiên đăng nhập.</p>
      <button className="btn primary" disabled={busy}>
        Lưu mật khẩu
      </button>
      <p role="status" className="text-red-700 text-sm">
        {msg}
      </p>
    </form>
  );
}
