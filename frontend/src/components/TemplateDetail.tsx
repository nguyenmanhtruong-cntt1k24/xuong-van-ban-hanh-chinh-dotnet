/* Công dụng file: Hộp thoại chi tiết mẫu, câu lệnh và bản xem trước. */
/** Ngăn chi tiết dùng dialog gốc: giữ focus, Escape và khóa thao tác nền. */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { CatalogIcon as Icon } from "./CatalogIcon";
import { Paper } from "./DocumentPaper";
import { levels } from "../utils/ui";
import { TemplateTags } from "./TemplateTags";
import type { Template } from "../types/models";

type Props = {
  item: Template; text: string; tab: "prompt" | "preview";
  setTab: (tab: "prompt" | "preview") => void; close: () => void;
  copy: () => void; compose: () => void; favorite: boolean;
  toggleFavorite: () => void; move: (delta: number) => void;
  notify: (text: string) => void;
};
const sectionLabels: Record<string, string> = {
  "VAI TRÒ VÀ NHIỆM VỤ": "Vai trò và nhiệm vụ", "THÔNG TIN ĐẦU VÀO": "Thông tin đầu vào",
  "CÁCH LÀM": "Cách làm", "SẢN PHẨM VÀ ĐỊNH DẠNG": "Sản phẩm và định dạng",
  "THỂ THỨC BẮT BUỘC": "Thể thức bắt buộc", "YÊU CẦU CHUNG": "Yêu cầu chung",
  "KIỂM TRA TRƯỚC KHI TRẢ KẾT QUẢ": "Kiểm tra trước khi trả kết quả", "--- DỮ LIỆU ---": "Dữ liệu",
};
function marked(text: string): ReactNode {
  return text.split(/(\[[^\]\n]+\])/g).map((part, i) => part.startsWith("[") && part.endsWith("]") ? <mark className="ph" key={i}>{part}</mark> : part);
}
function sections(text: string) {
  const result: { title: string; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    if (sectionLabels[line.trim()]) result.push({ title: line.trim(), lines: [] });
    else { if (!result.length) result.push({ title: "", lines: [] }); result[result.length - 1].lines.push(line); }
  }
  return result;
}

export function TemplateDetail(p: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const uid = useId();
  const parts = sections(p.text);
  useEffect(() => {
    const el = dialog.current!;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => { el.close(); document.body.style.overflow = oldOverflow; };
  }, []);
  useEffect(() => { body.current?.scrollTo({ top: 0 }); }, [p.item.id, p.tab]);
  return <dialog ref={dialog} className="drawer" aria-labelledby={uid + "-title"} onCancel={e => { e.preventDefault(); p.close(); }} onClick={e => { if (e.target === e.currentTarget) p.close(); }}>
    <div className="dr-head">
      <div className="dr-top"><span className="code">{p.item.id}</span><TemplateTags item={p.item} /><button className="btn btn-ghost btn-sm btn-icon" onClick={p.close} aria-label="Đóng chi tiết" autoFocus><Icon name="x" /></button></div>
      <h2 className="dr-title" id={uid + "-title"}>{p.item.title}</h2><p className="dr-sum">{p.item.summary}</p>
      <div className="dr-meta">{p.item.levels?.map(l => <span className="role" key={l}>{levels[l] || l}</span>)}<span className="tools-chip">Dùng tốt với {p.item.tools || "Claude, ChatGPT, Gemini"}</span></div>
      <div className="tabs" role="tablist" aria-label="Nội dung" onKeyDown={e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "Home" || e.key === "End") { e.preventDefault(); const next = e.key === "Home" ? "prompt" : e.key === "End" ? "preview" : p.tab === "prompt" ? "preview" : "prompt"; p.setTab(next); document.getElementById(uid + "-" + next)?.focus(); } }}>
        <button className="tab" id={uid + "-prompt"} role="tab" aria-selected={p.tab === "prompt"} aria-controls={uid + "-body"} tabIndex={p.tab === "prompt" ? 0 : -1} onClick={() => p.setTab("prompt")}><Icon name="doc" />Câu lệnh đầy đủ</button>
        <button className="tab" id={uid + "-preview"} role="tab" aria-selected={p.tab === "preview"} aria-controls={uid + "-body"} tabIndex={p.tab === "preview" ? 0 : -1} onClick={() => p.setTab("preview")}><Icon name="eye" />Xem trước mẫu</button>
      </div>
    </div>
    <div ref={body} className="dr-body" id={uid + "-body"} role="tabpanel" aria-labelledby={uid + "-" + p.tab} tabIndex={0}>
      {p.tab === "prompt" ? <>
        <div className="p-legend"><mark className="ph">[Ô cần điền]</mark> bạn tự điền <mark className="fill">Thông tin tự điền</mark> lấy từ mục Thông tin tự điền</div>
        <nav className="sec-nav" aria-label="Các phần câu lệnh">{parts.map((part, i) => part.title && <button key={i} onClick={() => body.current?.querySelectorAll(".psec")[i]?.scrollIntoView({ behavior: "smooth", block: "start" })}>{sectionLabels[part.title]}</button>)}</nav>
        {parts.map((part, i) => <section key={i} className={"psec " + (part.title === "--- DỮ LIỆU ---" ? "data" : "")}>
          {part.title && <h4>{sectionLabels[part.title]}</h4>}
          <div className="ptext">{marked(part.lines.join("\n").trim())}</div>
        </section>)}
      </> : <div className="paper-wrap"><p className="paper-cap"><Icon name="eye" />Bố cục mẫu minh họa. Hãy kiểm tra nội dung trước khi ban hành.</p>{p.item.preview?.length ? <Paper blocks={p.item.preview} /> : <pre className="paper">{p.item.body}</pre>}</div>}
      <div className="detail-classification"><b>Thẻ:</b> <TemplateTags item={p.item} /><p><b>Đơn vị:</b> {p.item.units?.join(" · ") || "Chưa gắn đơn vị"}</p></div>
    </div>
    <div className="dr-foot"><button className="btn btn-primary" onClick={p.copy}><Icon name="copy" />Sao chép câu lệnh</button><button className="btn" onClick={p.compose}><Icon name="pen" />Soạn văn bản</button><button className="btn btn-ghost btn-icon fav-btn" aria-label={p.favorite ? "Bỏ đánh dấu" : "Đánh dấu"} aria-pressed={p.favorite} onClick={p.toggleFavorite}><Icon name="star" /></button><button className="btn btn-ghost btn-icon" aria-label="Sao chép liên kết" onClick={async () => { try { await navigator.clipboard.writeText(location.href); p.notify("Đã sao chép liên kết."); } catch { p.notify("Không thể sao chép liên kết trên trình duyệt này."); } }}><Icon name="link" /></button><div className="push"><button className="btn btn-ghost btn-icon" aria-label="Câu lệnh trước" onClick={() => p.move(-1)}><Icon name="chev-l" /></button><button className="btn btn-ghost btn-icon" aria-label="Câu lệnh sau" onClick={() => p.move(1)}><Icon name="chev-r" /></button></div></div>
  </dialog>;
}
