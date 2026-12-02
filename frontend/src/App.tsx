/* Công dụng file: Điều phối phiên đăng nhập, dữ liệu chung, cache, hàng đợi đồng bộ và màn hình ứng dụng. */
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
import { templateTags } from "./utils/catalogTags";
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
  const [dark, setDark] = useState(() => {
    try { const theme = localStorage.getItem("dhhp.prompt.react.theme"); return theme ? theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; }
    catch { return false; }
  });
  useEffect(() => { try { localStorage.setItem("dhhp.prompt.react.theme", dark ? "dark" : "light"); } catch { } }, [dark]);
  const [aiSettings, setAISettings] = useState(false),
    [connection, setConnection] = useState<AIConnection>({
      provider: "openai",
      model: "",
      key: "",
    });
  const saveTail = useRef<Promise<void>>(Promise.resolve());
  const session = useRef(0);
  const snapshotRef = useRef(snapshot);
  const pendingRef = useRef<Record<string, unknown>>({});
  const prefix = user ? `workbench.account.${user.id}.react.` : "";
  function resetSession() {
    session.current++;
    setAccount();
    setUser(null);
    setSelected(null);
    snapshotRef.current = { templates: [], units: [], state: {} };
    setSnapshot(snapshotRef.current);
    pendingRef.current = {};
    setPending({});
    saveTail.current = Promise.resolve();
    setConnection({ provider: "openai", model: "", key: "" });
    setAISettings(false);
    setPassword(false);
    setOnline(false);
    setStatus("");
    setAgency(""); setDepartment(""); setLevel("");
    setQ(""); setTag([]); setUnit([]); setFavorites(false);
  }
  function signedIn(u: User) {
    resetSession();
    try {
      const cached = JSON.parse(localStorage.getItem(`workbench.account.${u.id}.react.pending`) || "{}");
      if (cached && typeof cached === "object" && !Array.isArray(cached)) pendingRef.current = cached;
      setPending({ ...pendingRef.current });
    } catch { }
    setAccount(u.id);
    setUser(u);
  }
  useEffect(() => {
    authApi.current()
      .then((r) => signedIn(r.user))
      .catch((e) => {
        setStatus((e as Error).message);
      })
      .finally(() => setLoading(false));
    const expired = () => {
      resetSession();
      setStatus("Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại.");
    };
    window.addEventListener("session-expired", expired);
    return () => window.removeEventListener("session-expired", expired);
  }, []);
  async function refresh() {
    if (!user) return;
    const generation = session.current;
    const current = () => session.current === generation;
    try {
      await saveTail.current.catch(() => {});
      if (!current()) return;
      const before = snapshotRef.current.state;
      const r = await workspaceApi.snapshot();
      if (!current()) return;
      const queued = { ...pendingRef.current };
      setPending({ ...queued });
      const newer = Object.fromEntries(Object.entries(snapshotRef.current.state).filter(([key, value]) => value !== before[key]));
      const state = { ...r.state, ...queued, ...newer };
      snapshotRef.current = { ...r, state };
      setSnapshot(snapshotRef.current);
      setAgency(String(state["stpnd30.practice.unit"] || ""));
      setLevel(String(state["stpnd30.practice.level"] || ""));
      setDepartment(String(state["stpnd30.practice.field"] || ""));
      try { localStorage.setItem(
        prefix + "snapshot",
        JSON.stringify({ ...r, state }),
      ); } catch { }
      for (const [key, value] of Object.entries(queued)) {
        const operation = saveTail.current.catch(() => {}).then(async () => {
          if (!current()) return;
          // A newer edit owns this key and must not be overwritten by replay.
          if (JSON.stringify(pendingRef.current[key]) !== JSON.stringify(value)) return;
          await workspaceApi.saveState(key, value);
          if (!current()) return;
          if (JSON.stringify(pendingRef.current[key]) === JSON.stringify(value)) delete pendingRef.current[key];
          try { localStorage.setItem(prefix + "pending", JSON.stringify(pendingRef.current)); } catch { }
          setPending({ ...pendingRef.current });
        });
        saveTail.current = operation;
        await operation;
      }
      if (!current()) return;
      setOnline(true);
      setStatus("Đã kết nối SQL Server.");
    } catch (e) {
      if (!current()) return;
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
          const state = { ...cache.state, ...pendingRef.current };
          snapshotRef.current = { ...cache, state };
          setSnapshot(snapshotRef.current);
          setAgency(String(state["stpnd30.practice.unit"] || ""));
          setLevel(String(state["stpnd30.practice.level"] || ""));
          setDepartment(String(state["stpnd30.practice.field"] || ""));
        }
        setPending({ ...pendingRef.current });
      } catch { }
    }
  }
  useEffect(() => {
    if (user) void refresh();
  }, [user?.id]);
  useEffect(() => {
    const reconnect = () => {
      if (user) void refresh();
    };
    window.addEventListener("online", reconnect);
    return () => window.removeEventListener("online", reconnect);
  }, [user?.id]);
  async function save(key: string, value: unknown) {
    const generation = session.current;
    const current = () => session.current === generation;
    const next = { ...snapshotRef.current, state: { ...snapshotRef.current.state, [key]: value } };
    snapshotRef.current = next;
    setSnapshot(next);
    const queued = { ...pendingRef.current, [key]: value };
    pendingRef.current = queued;
    setPending(queued);
    let persisted = false;
    try {
      localStorage.setItem(prefix + "pending", JSON.stringify(queued));
      persisted = true;
      localStorage.setItem(prefix + "snapshot", JSON.stringify(next));
    } catch {
      setStatus(
        "Bộ nhớ trình duyệt không khả dụng. Hãy giữ trang mở cho đến khi lưu thành công.",
      );
    }
    try {
      const operation = saveTail.current
        .catch(() => { })
        .then(() => {
          if (!current()) throw Error("Phiên tài khoản đã thay đổi. Bản lưu cũ không được gửi sang tài khoản mới.");
          return workspaceApi.saveState(key, value);
        });
      saveTail.current = operation.then(() => { }, () => { });
      await operation;
      if (!current()) return true;
      if (JSON.stringify(pendingRef.current[key]) === JSON.stringify(value))
        delete pendingRef.current[key];
      try { localStorage.setItem(prefix + "pending", JSON.stringify(pendingRef.current)); } catch { }
      setPending({ ...pendingRef.current });
      setOnline(true);
      setStatus("Đã lưu vào SQL Server.");
      return true;
    } catch (e) {
      if (!current()) throw e;
      setOnline(false);
      if (!persisted) {
        const message = (e as Error).message + " Chưa lưu được dữ liệu. Hãy giữ trang mở và thử lưu lại.";
        setStatus(message);
        throw Error(message);
      }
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
      [...new Set(snapshot.templates.flatMap(templateTags))].sort(
        (a, b) => a.localeCompare(b, "vi"),
      ),
    [snapshot.templates],
  );
  const records = snapshot.templates.filter(
    (t) =>
      norm(t.title).includes(
        norm(q),
      ) &&
      tag.every((x) => templateTags(t).includes(x)) &&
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
        "Còn dữ liệu chưa đồng bộ. Chỉ những mục đã lưu được tại trình duyệt mới có thể đồng bộ lại. Đăng xuất?",
      )
    )
      return;
    try {
      await authApi.logout();
      resetSession();
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  return (
    <div className={admin && user.role !== "nguoidung" ? undefined : "reference-catalog"} data-theme={dark ? "dark" : "light"}>
      {admin && user.role !== "nguoidung" ? (
        <Admin
          user={user}
          onChanged={() => void refresh()}
          home={() => setAdmin(false)}
          logout={() => void logout()}
        />
      ) : (
        <Catalog
          dark={dark}
          toggleTheme={() => setDark(v => !v)}
          aiConnected={!!(connection.key && connection.model)}
          account={<AccountBar compact user={user} admin={admin} home={() => setAdmin(false)} manage={() => setAdmin(true)} password={() => setPassword(true)} logout={() => void logout()} />}
          sync={<div role="status" className={"connection-status " + (online ? "" : "failed")}>
            {status}{" "}{Object.keys(pending).length > 0 && <span>{Object.keys(pending).length} mục chờ đồng bộ</span>}
            <button className="btn btn-sm" onClick={() => void refresh()}>Kết nối lại</button>
          </div>}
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
          save={(key, value) => save(key, value).catch(() => false)}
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
          units={snapshot.units}
          setConnection={setConnection}
          close={() => setSelected(null)}
          save={(d) => save("workbench.draft." + selected.id, d)}
        />
      )}
      {password && (
        <Modal title="Đổi mật khẩu" close={() => setPassword(false)}>
          <Password
            done={() => {
              resetSession();
            }}
          />
        </Modal>
      )}
      <footer hidden className="text-center text-xs text-slate-400 p-7">
        Xưởng văn bản hành chính · Kiểm tra nội dung trước khi ban hành
      </footer>
    </div>
  );
}
