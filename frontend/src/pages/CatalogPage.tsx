/* Công dụng file: Trang thư viện mẫu: tìm kiếm, bộ lọc, yêu thích và mở mẫu để soạn thảo. */
/** Thư viện React theo giao diện HTML tham chiếu; dữ liệu và bộ lọc lấy từ App. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { levels } from "../utils/ui";
import { splitTags, templateTags } from "../utils/catalogTags";
import { CatalogHeader, CatalogIntro, CatalogGuidelines, CatalogFooter } from "../components/CatalogLayout";
import { CatalogIcon as Icon } from "../components/CatalogIcon";
import { TemplateDetail } from "../components/TemplateDetail";
import { TemplateTags } from "../components/TemplateTags";
import type { Template } from "../types/models";

type Props = {
  templates: Template[]; records: Template[]; tags: string[]; units: string[];
  fav: string[]; tag: string[]; unit: string[]; level: string; agency: string;
  department: string; q: string; favorites: boolean;
  setTag: (v: string[]) => void; setUnit: (v: string[]) => void;
  setLevel: (v: string) => void; setAgency: (v: string) => void;
  setDepartment: (v: string) => void; setQ: (v: string) => void;
  setFavorites: (v: boolean) => void;
  save: (key: string, value: unknown) => Promise<boolean>;
  compose: (t: Template) => void; connect: () => void; message: (text: string) => void;
  account: ReactNode; sync: ReactNode; dark: boolean; toggleTheme: () => void; aiConnected: boolean;
};
const DHP = "Trường Đại học Hải Phòng (cơ quan chủ quản: Ủy ban nhân dân thành phố Hải Phòng)";
const shortLevels: Record<string, string> = { LD: "Lãnh đạo", CV: "Chuyên viên", KS: "Kiểm tra", VT: "Văn thư", GV: "Giảng viên" };
const roleStyle = (level: string) => ({ "--rc": `var(--lv-${level})` }) as CSSProperties;
export function Catalog(p: Props) {
  const [detail, setDetail] = useState<Template | null>(null);
  const [detailTab, setDetailTab] = useState<"prompt" | "preview">("prompt");
  const [toast, setToast] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [compact, setCompact] = useState(() => matchMedia("(max-width:760px)").matches);
  const search = useRef<HTMLInputElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const tags = [...new Set([...p.templates.flatMap(t => splitTags(t.cat)).filter(tag => p.tags.includes(tag)), ...p.tags])];
  const inLevel = (t: Template) => !p.level || t.levels?.includes(p.level);
  const prompt = (t: Template) => window.templateFields.fill(window.templateFields.source(t).bodyModel, {
    "Cơ quan ban hành": p.agency, "Đơn vị soạn thảo": p.department,
  }).text;
  const notify = (text: string) => { setToast(text); p.message(text); };
  const toggleFav = (id: string) => void p.save("stpnd30.practice.fav", p.fav.includes(id) ? p.fav.filter(x => x !== id) : [...p.fav, id]);
  const toggleTag = (tag: string) => p.setTag(p.tag.includes(tag) ? p.tag.filter(x => x !== tag) : [...p.tag, tag]);
  const toggleUnit = (unit: string) => p.setUnit(p.unit.includes(unit) ? p.unit.filter(x => x !== unit) : [...p.unit, unit]);
  const clear = () => { p.setQ(""); p.setTag([]); p.setUnit([]); p.setLevel(""); p.setFavorites(false); void p.save("stpnd30.practice.level", ""); };
  const goSearch = () => { document.getElementById("thu-vien")?.scrollIntoView({ behavior: "smooth" }); search.current?.focus({ preventScroll: true }); };
  async function copy(t: Template) {
    try { await navigator.clipboard.writeText(prompt(t)); notify("Đã sao chép câu lệnh."); }
    catch { notify("Không thể sao chép. Hãy mở câu lệnh để chọn nội dung."); open(t); }
  }
  function open(t: Template, tab: "prompt" | "preview" = "prompt") {
    setDetailTab(tab); setDetail(t);
    history.replaceState(null, "", "#" + encodeURIComponent(t.id));
  }
  function closeDetail() {
    setDetail(null);
    if (p.templates.some(t => t.id === decodeURIComponent(location.hash.slice(1)))) history.replaceState(null, "", location.pathname + location.search);
  }
  useEffect(() => {
    const readHash = () => {
      let id = ""; try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
      const t = p.templates.find(t => t.id === id);
      if (t) { setDetail(t); setDetailTab("prompt"); }
    };
    readHash(); window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, [p.templates]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"], dialog[open]')) return;
      const el = e.target as HTMLElement;
      const typing = /INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable;
      if ((!typing && e.key === "/") || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) { e.preventDefault(); goSearch(); }
    };
    const scroll = () => setScrolled(window.scrollY > 80);
    const mq = matchMedia("(max-width:760px)");
    const resize = () => setCompact(mq.matches);
    document.addEventListener("keydown", key); window.addEventListener("scroll", scroll, { passive: true }); mq.addEventListener("change", resize); scroll();
    return () => { document.removeEventListener("keydown", key); window.removeEventListener("scroll", scroll); mq.removeEventListener("change", resize); };
  }, []);
  useEffect(() => {
    if (!toolbar.current) return;
    const observer = new ResizeObserver(() => toolbar.current?.closest<HTMLElement>(".reference-catalog")?.style.setProperty("--tb-h", `${toolbar.current.offsetHeight}px`));
    observer.observe(toolbar.current); return () => observer.disconnect();
  }, []);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(""), 4000); return () => clearTimeout(timer); }, [toast]);

  return <>
    <CatalogHeader {...p} scrolled={scrolled} />
    <main id="top">
      <CatalogIntro templates={p.templates} q={p.q} setQ={p.setQ} goSearch={goSearch} />
      <section className="library" id="thu-vien" aria-labelledby="libTitle">
        <div className="wrap">
          <div className="lib-head">
            <div>
              <p className="eyebrow">Thư viện câu lệnh</p>
              <h2 id="libTitle">Tra cứu câu lệnh soạn thảo văn bản</h2>
            </div>
          </div>
          <div className="toolbar" id="toolbar" ref={toolbar}>
            <div className="tb-row">
              <div className="search-field">
                <Icon name="search" />
                <input ref={search} id="q" type="search" autoComplete="off" value={p.q} onChange={e => p.setQ(e.target.value)} placeholder="Tìm theo tên mẫu…" aria-label="Tìm theo tên mẫu" />{p.q && <button className="clear-q" onClick={() => { p.setQ(""); search.current?.focus(); }} aria-label="Xóa từ khóa">
                  <Icon name="x" />
                </button>}<kbd aria-hidden="true">/</kbd>
              </div>
              <label className="switch">
                <input type="checkbox" checked={p.favorites} onChange={e => p.setFavorites(e.target.checked)} />Chỉ câu lệnh đã đánh dấu <span className="n">{p.fav.length || ""}</span>
              </label>
            </div>
            <div className="tb-row">
              <div className="roles" role="group" aria-label="Vai trò">{[["", "Tất cả vai trò"], ...Object.entries(levels)].map(([key, label]) => <button key={key} className="role-chip" aria-pressed={p.level === key} onClick={() => { p.setLevel(key); void p.save("stpnd30.practice.level", key); }}>{key && <i className="rdot" style={roleStyle(key)} />}{label}<small>{p.templates.filter(t => !key || t.levels?.includes(key)).length}</small>
              </button>)}</div>
            </div>
          </div>
              <section className="side-card cats-card catalog-tags">
                <h3>Thẻ phân loại</h3>
                <div className="tag-list" role="group" aria-label="Lọc theo thẻ">
                  <button className="role-chip" aria-pressed={!p.tag.length} onClick={() => p.setTag([])}>Tất cả thẻ<small>{p.templates.filter(inLevel).length}</small></button>
                  {tags.map(tag => <button className="role-chip" key={tag} aria-pressed={p.tag.includes(tag)} onClick={() => toggleTag(tag)}>{tag}<small>{p.templates.filter(t => inLevel(t) && templateTags(t).includes(tag)).length}</small></button>)}
                </div>
                <p className="hint">Có thể chọn nhiều thẻ để thu hẹp kết quả.</p>
              </section>
          <div className="lib-grid">
            <aside className="side" aria-label="Bộ lọc và thông tin tự điền">
              {p.units.length > 0 && <details className="side-card fold-card">
                <summary>
                  <h3>Đơn vị sử dụng</h3>
                  <Icon name="chev-r" className="chev" />
                </summary>
                <div className="unit-options" role="group" aria-label="Lọc theo đơn vị">
                  <button className="task" aria-pressed={!p.unit.length} onClick={() => p.setUnit([])}>
                    <span className="tn">Tất cả đơn vị</span>
                  </button>{p.units.map(unit => <button className="task" key={unit} aria-pressed={p.unit.includes(unit)} onClick={() => toggleUnit(unit)}>
                    <span className="tn">{unit}</span>
                    <span className="n">{p.templates.filter(t => inLevel(t) && t.units?.includes(unit)).length}</span>
                  </button>)}</div>
                <p className="hint">Hiện mẫu thuộc ít nhất một đơn vị đã chọn.</p>
              </details>}
              <details key={"fill-" + compact} className="side-card fold-card" open={!compact}>
                <summary>
                  <h3>Thông tin tự điền</h3>
                  <Icon name="chev-r" className="chev" />
                </summary>
                <div className="fld">
                  <label htmlFor="unit">Cơ quan ban hành và cơ quan chủ quản</label>
                  <textarea id="unit" rows={2} value={p.agency} onChange={e => p.setAgency(e.target.value)} onBlur={() => void p.save("stpnd30.practice.unit", p.agency)} placeholder="[TÊN CƠ QUAN BAN HÀNH]" />
                  <button className="link-btn" onClick={() => { p.setAgency(DHP); void p.save("stpnd30.practice.unit", DHP); }}>
                    <Icon name="wand" />Dùng thông tin Trường Đại học Hải Phòng</button>
                </div>
                <div className="fld">
                  <label htmlFor="field">Đơn vị, bộ phận soạn thảo</label>
                  <input id="field" list="dhpUnits" value={p.department} onChange={e => p.setDepartment(e.target.value)} onBlur={() => void p.save("stpnd30.practice.field", p.department)} placeholder="Ví dụ: Văn phòng Trường" autoComplete="off" />
                  <datalist id="dhpUnits">{p.units.map(unit => <option key={unit} value={unit} />)}</datalist>
                </div>
                <p className="hint">Thông tin được ghi nhớ theo tài khoản của bạn.</p>
              </details>
              <details key={"legend-" + compact} className="side-card fold-card" open={!compact}>
                <summary>
                  <h3>Chú thích</h3>
                  <Icon name="chev-r" className="chev" />
                </summary>
                <div className="legend">
                  <div>
                    <mark className="ph">[Ô cần điền]</mark> bạn tự điền</div>
                  <div>
                    <mark className="fill">Thông tin tự điền</mark> lấy từ ô bên trên</div>
                  <div>
                    <span className="eye">
                      <Icon name="eye" />
                    </span>Xem trước mẫu hiện bố cục văn bản</div>
                </div>
              </details>
            </aside>
            <div className="results">
              <div className="res-head">
                <h3>Danh mục câu lệnh</h3>
                <p className="count" aria-live="polite">Hiển thị <b>{p.records.length}</b> / {p.templates.length} câu lệnh</p>
              </div>
              <div className="active">
                {p.q && <button className="achip" onClick={() => p.setQ("")}>Từ khóa: {p.q}<Icon name="x" />
                </button>}
                {p.level && <button className="achip" onClick={() => { p.setLevel(""); void p.save("stpnd30.practice.level", ""); }}>{levels[p.level]}<Icon name="x" />
                </button>}
                {p.tag.map(tag => <button key={tag} className="achip" onClick={() => toggleTag(tag)}>{tag}<Icon name="x" />
                </button>)}
                {p.unit.map(unit => <button key={unit} className="achip" onClick={() => toggleUnit(unit)}>{unit}<Icon name="x" />
                </button>)}
                {p.favorites && <button className="achip" onClick={() => p.setFavorites(false)}>Đã đánh dấu<Icon name="x" />
                </button>}
                {(p.q || p.level || p.tag.length > 0 || p.unit.length > 0 || p.favorites) && <button className="aclear" onClick={clear}>Bỏ tất cả bộ lọc</button>}
              </div>
              <div className="cards">{p.records.map(t => <article className="card" key={t.id} id={t.id}>
                <div className="card-top">
                  <span className="code">{t.id}</span>
                  <TemplateTags item={t} />
                  <button className="star" aria-pressed={p.fav.includes(t.id)} aria-label={(p.fav.includes(t.id) ? "Bỏ đánh dấu " : "Đánh dấu ") + t.id} onClick={() => toggleFav(t.id)}>
                    <Icon name="star" />
                  </button>
                </div>
                <h3 className="card-title">
                  <a href={"#" + t.id} onClick={e => { e.preventDefault(); open(t); }}>{t.title}</a>
                </h3>
                <p className="summary">{t.summary}</p>
                <div className="meta-row">{t.levels?.map(l => <span className="role" key={l} style={roleStyle(l)}>{shortLevels[l] || l}</span>)}</div>
                <div className="card-actions">
                  <button className="btn btn-primary btn-sm" onClick={() => void copy(t)}>
                    <Icon name="copy" />Sao chép câu lệnh</button>
                  <button className="btn btn-sm" onClick={() => p.compose(t)}>
                    <Icon name="pen" />Soạn văn bản</button>
                  <span className="push">
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => open(t)} aria-label={"Xem câu lệnh đầy đủ " + t.id} title="Xem câu lệnh đầy đủ">
                      <Icon name="doc" />
                    </button>
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => open(t, "preview")} aria-label={"Xem trước mẫu " + t.id} title="Xem trước mẫu">
                      <Icon name="eye" />
                    </button>
                  </span>
                </div>
                <p className="tools">Dùng tốt với <b>{t.tools || "Claude, ChatGPT, Gemini"}</b>
                </p>
              </article>)}
                {!p.records.length && <div className="empty">
                  <Icon name="search" />
                  <p>Không có câu lệnh khớp bộ lọc. Thử từ khóa khác hoặc bỏ bớt bộ lọc.</p>
                  <button className="btn" onClick={clear}>Bỏ tất cả bộ lọc</button>
                </div>}</div>
            </div>
          </div>
          <div className="catalog-sync">{p.sync}</div>
        </div>
      </section>
      <CatalogGuidelines />
    </main>
    <CatalogFooter connect={p.connect} />
    {toast && <div className="catalog-toast" role="status">
      <Icon name="check" />{toast}</div>}
    {scrolled && <button className="catalog-to-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Lên đầu trang">
      <Icon name="arrow-up" />
    </button>}
    {detail && <TemplateDetail item={detail} text={prompt(detail)} tab={detailTab} setTab={setDetailTab} close={closeDetail} copy={() => void copy(detail)} compose={() => { closeDetail(); p.compose(detail); }} favorite={p.fav.includes(detail.id)} toggleFavorite={() => toggleFav(detail.id)} notify={notify} move={delta => { const pool = p.records.some(t => t.id === detail.id) ? p.records : p.templates; const i = pool.findIndex(t => t.id === detail.id); const next = pool[(i + delta + pool.length) % pool.length]; if (next) open(next, detailTab); }} />}
  </>;
}
