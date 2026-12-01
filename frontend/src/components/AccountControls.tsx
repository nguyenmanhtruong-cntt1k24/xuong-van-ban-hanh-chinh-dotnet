/* Công dụng file: Thanh tài khoản và giao diện cấu hình kết nối AI. */
/** Thanh tài khoản và hộp thiết lập AI; API key chỉ nằm trong state của trang. */
import { Modal } from "./Modal";
import { roles } from "../utils/ui";
import type { User } from "../types/models";
import type { AIConnection } from "../api/aiApi";
export type { AIConnection } from "../api/aiApi";
export function AccountBar({
  user,
  admin,
  home,
  manage,
  password,
  logout,
  compact = false,
}: {
  user: User;
  admin: boolean;
  home: () => void;
  manage: () => void;
  password: () => void;
  logout: () => void;
  compact?: boolean;
}) {
  if (compact) return (
    <details className="catalog-account">
      <summary aria-label="Tài khoản và quản lý"><span className="account-avatar" aria-hidden="true">{user.name.trim().charAt(0).toUpperCase()}</span><span className="account-name">{user.name}</span></summary>
      <div className="account-dropdown">
        <strong>{user.name}</strong><span className="account-role">{roles[user.role]}</span>
        <button onClick={e => { home(); e.currentTarget.closest("details")?.removeAttribute("open"); }}>Trang soạn thảo</button>
        {user.role !== "nguoidung" && <button onClick={manage} aria-pressed={admin}>Quản lý</button>}
        <button onClick={e => { password(); e.currentTarget.closest("details")?.removeAttribute("open"); }}>Đổi mật khẩu</button>
        <button onClick={logout}>Đăng xuất</button>
      </div>
    </details>
  );
  return (
    <div className="account-bar">
      <strong>
        {user.name} · {roles[user.role]}
      </strong>
      <button className="btn" onClick={home}>
        Trang soạn thảo
      </button>
      {user.role !== "nguoidung" && (
        <button className="btn" onClick={manage} aria-pressed={admin}>
          Quản lý
        </button>
      )}
      <button className="btn" onClick={password}>
        Đổi mật khẩu
      </button>
      <button className="btn" onClick={logout}>
        Đăng xuất
      </button>
    </div>
  );
}
export function AISettings({
  value,
  change,
  close,
}: {
  value: AIConnection;
  change: (v: AIConnection) => void;
  close: () => void;
}) {
  return (
    <Modal title="Kết nối AI" close={close} kind="settings">
      <div className="settings-body">
        <p className="muted">
          API key chỉ giữ trong bộ nhớ của trang, không lưu vào bản nháp hay
          tệp. Nội dung sẽ được gửi đến nhà cung cấp bạn chọn khi bấm nút AI.
        </p>
        <label htmlFor="provider-global">Nhà cung cấp</label>
        <select
          id="provider-global"
          value={value.provider}
          onChange={(e) => change({ ...value, provider: e.target.value })}
        >
          <option value="openai">OpenAI</option>
          <option value="gemini">Google Gemini</option>
        </select>
        <label htmlFor="model-global">Tên model trong tài khoản API</label>
        <input
          id="model-global"
          value={value.model}
          onChange={(e) => change({ ...value, model: e.target.value })}
          placeholder="Nhập chính xác mã model"
          autoComplete="off"
        />
        <label htmlFor="key-global">API key</label>
        <input
          id="key-global"
          type="password"
          value={value.key}
          onChange={(e) => change({ ...value, key: e.target.value })}
          autoComplete="off"
        />
        <div className="buttons">
          <button className="btn primary" onClick={close}>
            Áp dụng kết nối
          </button>
        </div>
        <p className="muted">
          Sử dụng tài khoản API riêng của nhà cung cấp; gói thuê bao ứng dụng
          trò chuyện không tự cấp quyền API.
        </p>
      </div>
    </Modal>
  );
}
