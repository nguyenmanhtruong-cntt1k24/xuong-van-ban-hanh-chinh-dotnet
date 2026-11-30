/** Điều phối đăng nhập, tải dữ liệu, hàng đợi đồng bộ và chuyển màn hình. */
import { useEffect, useState, useMemo, useRef } from "react";
import { Catalog } from "./pages/CatalogPage";
import { Login } from "./pages/LoginPage";
import {
  AccountBar,
  AISettings,
  type AIConnection,
} from "./components/AccountControls";
import { Modal } from "./components/Modal";
import { Password } from "./components/PasswordForm";
import { Composer } from "./components/DocumentComposer";
import { setAccount } from "./api/HttpClient";
import { authApi } from "./api/authApi";
import { workspaceApi } from "./api/workspaceApi";
import { norm } from "./utils/ui";
import type { User, Template, Snapshot, Draft } from "./types/models";
import { Admin } from "./pages/AdminPage";

export default function App() {
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [status, setStatus] = useState(""),
    [snapshot, setSnapshot] = useState<Snapshot>({
      templates: [],
      units: [],
      state: {},
    }),
    [pending, setPending] = useState<Record<string, unknown>>({}),
    [admin, setAdmin] = useState(location.pathname.includes("admin")),
    [q, setQ] = useState(""),
    [tag, setTag] = useState<string[]>([]),
    [unit, setUnit] = useState<string[]>([]),
    [level, setLevel] = useState(""),
    [favorites, setFavorites] = useState(false),
    [selected, setSelected] = useState<Template | null>(null),
    [password, setPassword] = useState(false),
    [agency, setAgency] = useState(""),
    [department, setDepartment] = useState("");
  const [online, setOnline] = useState(false);
  const [aiSettings, setAISettings] = useState(false),
    [connection, setConnection] = useState<AIConnection>({
      provider: "openai",
      model: "",
      key: "",
    });
  const saveTail = useRef<Promise<void>>(Promise.resolve());
  const prefix = user ? `workbench.account.${user.id}.react.` : "";
  function signedIn(u: User) {
    try {
      sessionStorage.setItem("workbench.active-page", "1");
    } catch {}
    setAccount(u.id);
    setUser(u);
  }
  useEffect(() => {
    (async () => {
      let active = false;
      try {
        active = sessionStorage.getItem("workbench.active-page") === "1";
      } catch {}
      if (!active) await authApi.logout();
      return authApi.current();
    })()
      .then((r) => signedIn(r.user))
      .catch((e) => {
        setStatus((e as Error).message);
      })
      .finally(() => setLoading(false));
    const expired = () => {
      setAccount();
      setUser(null);
      setSelected(null);
      setSnapshot({ templates: [], units: [], state: {} });
      setStatus("Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại.");
    };
    window.addEventListener("session-expired", expired);
    return () => window.removeEventListener("session-expired", expired);
  }, []);
  async function refresh() {
    if (!user) return;
    try {
      const r = await workspaceApi.snapshot();
      let queued: Record<string, unknown> = {};
      try {
        queued = JSON.parse(localStorage.getItem(prefix + "pending") || "{}");
      } catch {}
      const state = { ...r.state, ...queued };
      setSnapshot({ ...r, state });
      setAgency(String(state["stpnd30.practice.unit"] || ""));
      setLevel(String(state["stpnd30.practice.level"] || ""));
      setDepartment(String(state["stpnd30.practice.field"] || ""));
      localStorage.setItem(
        prefix + "snapshot",
        JSON.stringify({ ...r, state }),
      );
      for (const [key, value] of Object.entries(queued)) {
        await workspaceApi.saveState(key, value);
        delete queued[key];
        localStorage.setItem(prefix + "pending", JSON.stringify(queued));
      }
      setPending(queued);
      setOnline(true);
      setStatus("Đã kết nối SQL Server.");
    } catch (e) {
      setOnline(false);
      setStatus(
        (e as Error).message +
          " Dữ liệu chưa đồng bộ được giữ tại trình duyệt.",
      );
      try {
        const cache = JSON.parse(
          localStorage.getItem(prefix + "snapshot") || "null",
        );
        if (cache) {
          setSnapshot(cache);
          setAgency(String(cache.state["stpnd30.practice.unit"] || ""));
          setLevel(String(cache.state["stpnd30.practice.level"] || ""));
          setDepartment(String(cache.state["stpnd30.practice.field"] || ""));
        }
        setPending(
          JSON.parse(localStorage.getItem(prefix + "pending") || "{}"),
        );
      } catch {}
    }
  }
  useEffect(() => {
    if (user) void refresh();
  }, [user?.id]);
  useEffect(() => {
    if (!user) return;
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      try {
        sessionStorage.removeItem("workbench.active-page");
      } catch {}
      setAccount();
      setSelected(null);
      setUser(null);
      setSnapshot({ templates: [], units: [], state: {} });
      void authApi.logoutOnPageExit().catch(() => {});
    };
    const visibility = () => {
      if (document.visibilityState === "hidden") end();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", end);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", end);
    };
  }, [user?.id]);
  useEffect(() => {
    const reconnect = () => {
      if (user) void refresh();
    };
    window.addEventListener("online", reconnect);
    return () => window.removeEventListener("online", reconnect);
  }, [user?.id]);
  async function save(key: string, value: unknown) {
    const next = { ...snapshot, state: { ...snapshot.state, [key]: value } };
    setSnapshot(next);
    let queued: Record<string, unknown> = {};
    try {
      queued = JSON.parse(localStorage.getItem(prefix + "pending") || "{}");
      queued[key] = value;
      localStorage.setItem(prefix + "snapshot", JSON.stringify(next));
      localStorage.setItem(prefix + "pending", JSON.stringify(queued));
      setPending(queued);
    } catch {
      setStatus(
        "Bộ nhớ trình duyệt không khả dụng. Hãy giữ trang mở cho đến khi lưu thành công.",
      );
    }
    try {
      const operation = saveTail.current
        .catch(() => {})
        .then(() => workspaceApi.saveState(key, value));
      saveTail.current = operation.then(() => {});
      await operation;
      queued = JSON.parse(localStorage.getItem(prefix + "pending") || "{}");
      if (JSON.stringify(queued[key]) === JSON.stringify(value))
        delete queued[key];
      localStorage.setItem(prefix + "pending", JSON.stringify(queued));
      setPending({ ...queued });
      setOnline(true);
      setStatus("Đã lưu vào SQL Server.");
      return true;
    } catch (e) {
      setOnline(false);
      setStatus(
        (e as Error).message +
          " Đã giữ bản lưu tại trình duyệt, đang chờ đồng bộ.",
      );
      return false;
    }
  }
  const fav = Array.isArray(snapshot.state["stpnd30.practice.fav"])
    ? (snapshot.state["stpnd30.practice.fav"] as string[])
    : [];
  const tags = useMemo(
    () =>
      [...new Set(snapshot.templates.flatMap((t) => t.tags || [t.cat]))].sort(
        (a, b) => a.localeCompare(b, "vi"),
      ),
    [snapshot.templates],
  );
  const records = snapshot.templates.filter(
    (t) =>
      norm([t.id, t.title, t.summary, ...(t.tags || [])].join(" ")).includes(
        norm(q),
      ) &&
      tag.every((x) => (t.tags || [t.cat]).includes(x)) &&
      (!unit.length || unit.some((x) => t.units?.includes(x))) &&
      (!level || t.levels?.includes(level)) &&
      (!favorites || fav.includes(t.id)),
  );
  if (loading)
    return (
      <main className="p-10" role="status">
        Đang kiểm tra phiên đăng nhập…
      </main>
    );
  if (!user) return <Login done={signedIn} />;
  async function logout() {
    if (
      Object.keys(pending).length &&
      !confirm(
        "Còn dữ liệu chưa đồng bộ. Dữ liệu vẫn được giữ riêng cho tài khoản này. Đăng xuất?",
      )
    )
      return;
    try {
      await authApi.logout();
      setAccount();
      setUser(null);
      setSnapshot({ templates: [], units: [], state: {} });
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  return (
    <>
      {!admin && (
        <AccountBar
          user={user}
          admin={admin}
          home={() => setAdmin(false)}
          manage={() => setAdmin(true)}
          password={() => setPassword(true)}
          logout={() => void logout()}
        />
      )}
      {!admin && (
        <div
          role="status"
          className={"connection-status " + (online ? "" : "failed")}
        >
          {status}{" "}
          {Object.keys(pending).length > 0 && (
            <span>{Object.keys(pending).length} mục chờ đồng bộ</span>
          )}
          <button className="btn" onClick={() => void refresh()}>
            Kết nối lại
          </button>
        </div>
      )}
      {admin && user.role !== "nguoidung" ? (
        <Admin
          user={user}
          onChanged={() => void refresh()}
          home={() => setAdmin(false)}
          logout={() => void logout()}
        />
      ) : (
        <Catalog
          templates={snapshot.templates}
          records={records}
          tags={tags}
          units={snapshot.units}
          fav={fav}
          tag={tag}
          unit={unit}
          level={level}
          agency={agency}
          department={department}
          q={q}
          favorites={favorites}
          setTag={setTag}
          setUnit={setUnit}
          setLevel={setLevel}
          setAgency={setAgency}
          setDepartment={setDepartment}
          setQ={setQ}
          setFavorites={setFavorites}
          save={save}
          compose={setSelected}
          connect={() => setAISettings(true)}
          message={setStatus}
        />
      )}
      {aiSettings && (
        <AISettings
          value={connection}
          change={setConnection}
          close={() => setAISettings(false)}
        />
      )}
      {selected && (
        <Composer
          key={selected.id}
          item={selected}
          saved={
            snapshot.state["workbench.draft." + selected.id] as
              Draft | undefined
          }
          agency={agency}
          department={department}
          connection={connection}
          setConnection={setConnection}
          close={() => setSelected(null)}
          save={(d) => save("workbench.draft." + selected.id, d)}
        />
      )}
      {password && (
        <Modal title="Đổi mật khẩu" close={() => setPassword(false)}>
          <Password
            done={() => {
              setPassword(false);
              setAccount();
              setUser(null);
            }}
          />
        </Modal>
      )}
      <footer hidden className="text-center text-xs text-slate-400 p-7">
        Xưởng văn bản hành chính · Kiểm tra nội dung trước khi ban hành
      </footer>
    </>
  );
}
