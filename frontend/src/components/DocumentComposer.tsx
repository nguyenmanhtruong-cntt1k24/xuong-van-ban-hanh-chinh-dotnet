/* Công dụng file: Khung soạn văn bản: trường ngoài bảng ở trái, sửa bảng ở giữa, xem trước và lưu/xuất Word. */
/** Soạn một mẫu: điền ô, sửa bản nháp, gọi AI và xuất DOCX; lưu qua callback save. */
import { useState, useMemo, useEffect, useRef } from "react";
import { Modal } from "./Modal";
import { Paper } from "./DocumentPaper";
import { DocumentTableEditor } from "./DocumentTableEditor";
import { preserveTableEdits } from "../utils/documentTables";
import { TemplateTags } from "./TemplateTags";
import { CatalogIcon as Icon } from "./CatalogIcon";
import { aiApi, type AIMode, type AIConnection } from "../api/aiApi";
import { documentExportApi } from "../api/documentExportApi";
import { download } from "../utils/ui";
import type { Block, Template, Draft, Range } from "../types/models";

function fillBlocks(
  blocks: Block[],
  values: Record<string, string>,
  infer: boolean,
): Block[] {
  const model = window.templateFields.parse(blocks.map(b => window.templateFields.blockText(b)).join("\n\n"), { infer });
  const occurrences = new Map<string, string[]>();
  for (const field of model.tokens) {
    occurrences.set(field.token, [...(occurrences.get(field.token) || []), field.key]);
  }
  const fill = (o: unknown): unknown =>
    typeof o === "string"
      ? (() => {
        const part = window.templateFields.parse(o, { infer });
        const remapped = { ...part, tokens: part.tokens.map(field => ({ ...field, key: occurrences.get(field.token)?.shift() || field.key })) };
        return window.templateFields.fill(remapped, values).text;
      })()
      : Array.isArray(o)
        ? o.map(fill)
        : o && typeof o === "object"
          ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fill(v)]))
          : o;
  return fill(blocks) as Block[];
}

export function Composer({
  item,
  saved,
  agency,
  department,
  units,
  connection,
  setConnection,
  close,
  save,
}: {
  item: Template;
  saved?: Draft;
  agency: string;
  department: string;
  units: string[];
  connection: AIConnection;
  setConnection: (v: AIConnection) => void;
  close: () => void;
  save: (d: Draft) => Promise<boolean>;
}) {
  const source = useMemo(() => window.templateFields.source(item), [item]);
  const formFields = useMemo(() => {
    // Dùng vị trí trong cùng model để không ẩn nhầm người ký trùng tên ô bảng.
    let offset = 0;
    const tableSpans: { start: number; end: number }[] = [];
    for (const block of source.blocks) {
      const content = window.templateFields.blockText(block);
      if (!content) continue;
      if (block.k === "table") tableSpans.push({ start: offset, end: offset + content.length });
      offset += content.length + 2;
    }
    return source.fields.filter(field => field.promptOnly || source.model.tokens
      .filter(token => token.key === field.key)
      .some(token => !tableSpans.some(span => token.start >= span.start && token.end <= span.end)));
  }, [source]);
  const [values, setValues] = useState<Record<string, string>>(
    saved?.values || {
      "Cơ quan ban hành": agency,
      "Đơn vị soạn thảo": department,
    },
  ),
    [text, setText] = useState(
      saved?.text ||
      window.templateFields.fill(source.model, {
        "Cơ quan ban hành": agency,
        "Đơn vị soạn thảo": department,
      }).text,
    ),
    [context, setContext] = useState(saved?.context || ""),
    [dirty, setDirty] = useState(saved?.dirty ?? false),
    [blocks, setBlocks] = useState<Block[]>(
      saved?.blocks ||
      fillBlocks(
        source.blocks,
        { "Cơ quan ban hành": agency, "Đơn vị soạn thảo": department },
        !item.preview?.length,
      ),
    ),
    [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false),
    [review, setReview] = useState(""),
    [changed, setChanged] = useState(false);
  const revision = useRef(0);
  function markChanged() { revision.current++; setChanged(true); }
  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);
  const [ranges, setRanges] = useState<Range[]>(
    saved?.fieldRanges?.length
      ? (() => {
        const keys = new Map<string, string[]>();
        for (const field of source.model.tokens) keys.set(field.token, [...(keys.get(field.token) || []), field.key]);
        const counts = new Map<string, number>();
        for (const range of saved.fieldRanges) counts.set(range.token, (counts.get(range.token) || 0) + 1);
        const safeTokens = new Set([...keys].filter(([token, entries]) => counts.get(token) === entries.length).map(([token]) => token));
        return saved.fieldRanges.filter(range => safeTokens.has(range.token)).map(range => ({ ...range, key: keys.get(range.token)!.shift()! }));
      })()
      : saved?.text
        ? window.templateFields.recover(
          source.model,
          saved.values || {},
          saved.text,
        )
        : window.templateFields.fill(source.model, {
          "Cơ quan ban hành": agency,
          "Đơn vị soạn thảo": department,
        }).ranges,
  );
  const [pane, setPane] = useState<"form" | "draft" | "paper">("form");
  const [showConnection, setShowConnection] = useState(false);
  const filledCount = formFields.filter(f => values[f.key]?.trim()).length;
  function updateField(key: string, value: string) {
    const nextValues = { ...values, [key]: value };
    setValues(nextValues);
    markChanged();
    let nextText = text;
    const nextRanges = ranges.map((r) => ({ ...r }));
    for (const range of nextRanges
      .filter((r) => r.key === key)
      .sort((a, b) => b.start - a.start)) {
      const replacement = value || range.token,
        oldEnd = range.end,
        delta = replacement.length - (range.end - range.start);
      nextText =
        nextText.slice(0, range.start) + replacement + nextText.slice(oldEnd);
      range.end = range.start + replacement.length;
      for (const other of nextRanges)
        if (other !== range && other.start >= oldEnd) {
          other.start += delta;
          other.end += delta;
        }
    }
    const nextBlocks = preserveTableEdits(
      fillBlocks(source.blocks, values, !item.preview?.length), blocks,
      fillBlocks(source.blocks, nextValues, !item.preview?.length),
    );
    if (!dirty && nextBlocks.length) {
      nextText = nextBlocks.map(block => window.templateFields.blockText(block)).filter(Boolean).join("\n\n");
      setRanges(window.templateFields.recover(source.model, nextValues, nextText));
    } else setRanges(nextRanges);
    setText(nextText);
    setBlocks(nextBlocks);
    if (
      !nextRanges.some((r) => r.key === key) &&
      source.fields.some((f) => f.key === key) &&
      !source.fields.find((f) => f.key === key)?.promptOnly
    )
      setMsg(
        "Vị trí này đã được sửa trực tiếp. Nội dung biên tập được giữ nguyên; tạo lại từ mẫu để khôi phục liên kết.",
      );
  }
  function editDraft(next: string) {
    let start = 0,
      end = text.length,
      newEnd = next.length;
    while (start < end && start < newEnd && text[start] === next[start])
      start++;
    while (
      end > start &&
      newEnd > start &&
      text[end - 1] === next[newEnd - 1]
    ) {
      end--;
      newEnd--;
    }
    const delta = newEnd - end;
    setRanges(
      ranges
        .filter((r) => r.end <= start || r.start >= end)
        .map((r) =>
          r.start >= end
            ? { ...r, start: r.start + delta, end: r.end + delta }
            : r,
        ),
    );
    setText(next);
    setDirty(true);
    markChanged();
  }
  function changeTable(index: number, rows: string[][]) {
    if (dirty) return;
    const next = blocks.map((block, i) => i === index ? { ...block, rows } : block);
    const nextText = next.map(block => window.templateFields.blockText(block)).filter(Boolean).join("\n\n");
    setBlocks(next);
    setText(nextText);
    setRanges(window.templateFields.recover(source.model, values, nextText));
    markChanged();
  }
  const prompt =
    window.templateFields.fill(source.bodyModel, values).text +
    "\n\nTHÔNG TIN ĐÃ ĐIỀN:\n" +
    Object.entries(values)
      .filter(([, v]) => v)
      .map(([k, v]) => k + ": " + v)
      .join("\n") +
    "\n\nDỮ LIỆU BỔ SUNG:\n" +
    context;
  function leave() {
    if (!changed || confirm("Bạn có thay đổi chưa lưu. Đóng cửa sổ soạn thảo?"))
      close();
  }
  function make() {
    if (text.trim() && !confirm("Thay bản thảo hiện tại bằng mẫu đã điền?"))
      return;
    const bs = fillBlocks(source.blocks, values, !item.preview?.length);
    setBlocks(bs);
    const filled = window.templateFields.fill(source.model, values);
    setText(filled.text);
    setRanges(filled.ranges);
    setDirty(false);
    markChanged();
    setMsg("Đã tạo bản thảo từ mẫu.");
    setPane("draft");
  }
  async function runAI(mode: AIMode) {
    if (!connection.key || !connection.model)
      return setMsg("Hãy mở Kết nối AI và nhập model, API key.");
    if (mode === "review" && !text.trim())
      return setMsg("Chưa có bản thảo để rà soát.");
    if (
      mode === "generate" &&
      text.trim() &&
      !confirm("AI sẽ thay bản thảo hiện tại. Tiếp tục?")
    )
      return;
    setBusy(true);
    setMsg("Đang chờ AI…");
    try {
      const r = await aiApi.complete({
        ...connection,
        mode,
        prompt:
          mode === "review"
            ? prompt + "\n\nBẢN THẢO CẦN RÀ SOÁT:\n" + text
            : prompt,
      });
      if (mode === "review") setReview(r.text);
      else {
        setText(r.text);
        setRanges([]);
        setDirty(true);
        markChanged();
        setPane("draft");
      }
      setMsg("Đã nhận kết quả AI.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function exportWord() {
    if (!text.trim()) return setMsg("Hãy tạo hoặc nhập bản thảo trước.");
    setBusy(true);
    try {
      download(
        await documentExportApi.word({ text, blocks: dirty ? null : blocks }),
        item.id + "-van-ban.docx",
      );
      setMsg("Đã tải Word.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      wide
      kind="studio"
      title={item.id + " · " + item.title}
      close={leave}
    >
      <header className="st-head">
        <div className="st-id"><span className="code">{item.id}</span><div><h2>{item.title}</h2><TemplateTags item={item} /></div></div>
        <button className="btn btn-glass btn-sm" onClick={() => { setPane("form"); setShowConnection(v => !v); }}><Icon name="spark" /><span className="ai-label">Kết nối AI</span></button>
        <button className="btn btn-glass btn-sm btn-icon" onClick={leave} aria-label="Đóng khung soạn thảo"><Icon name="x" /></button>
      </header>
      <nav className="st-tabs" role="tablist" aria-label="Khu vực soạn thảo" onKeyDown={e => {
        const panes = ["form", "draft", "paper"] as const;
        const i = panes.indexOf(pane);
        const next = e.key === "ArrowRight" ? panes[(i + 1) % 3] : e.key === "ArrowLeft" ? panes[(i + 2) % 3] : e.key === "Home" ? "form" : e.key === "End" ? "paper" : null;
        if (next) { e.preventDefault(); setPane(next); document.getElementById("studio-tab-" + next)?.focus(); }
      }}>
        {([["form", "Thông tin"], ["draft", "Bản thảo"], ["paper", "Xem trước"]] as const).map(([key, label]) => <button key={key} id={"studio-tab-" + key} role="tab" aria-selected={pane === key} aria-controls={"studio-pane-" + key} tabIndex={pane === key ? 0 : -1} onClick={() => setPane(key)}>{label}</button>)}
      </nav>
      <div className="st-body">
        <section id="studio-pane-form" className={"pane " + (pane === "form" ? "on" : "")} aria-label="Thông tin văn bản">
          <div className="pane-head"><h3>Thông tin văn bản</h3><span className="small muted">{filledCount} / {formFields.length} ô đã điền</span></div>
          <div className="progress" aria-hidden="true"><span style={{ width: `${formFields.length ? filledCount / formFields.length * 100 : 0}%` }} /></div>
          <p className="muted">
            Điền các ô của mẫu. Các ô chưa điền sẽ được giữ nguyên.
          </p>
          <h4 className="small muted">THÔNG TIN CHUNG</h4>
          <label className="field">
            Cơ quan ban hành
            <input aria-label="Cơ quan ban hành" value={values["Cơ quan ban hành"] || ""} onChange={e => updateField("Cơ quan ban hành", e.target.value)} />
          </label>
          <label className="field">
            Đơn vị soạn thảo
            <select aria-label="Đơn vị soạn thảo" value={values["Đơn vị soạn thảo"] || ""} onChange={e => updateField("Đơn vị soạn thảo", e.target.value)}>
              <option value="">Chọn đơn vị soạn thảo</option>
              {values["Đơn vị soạn thảo"] && !units.includes(values["Đơn vị soạn thảo"]) && <option value={values["Đơn vị soạn thảo"]}>{values["Đơn vị soạn thảo"]} (đã lưu)</option>}
              {units.map(unit => <option key={unit} value={unit}>{unit}</option>)}
            </select>
            {!units.length && <span className="small muted">Chưa có đơn vị. Thêm tại Quản lý đơn vị.</span>}
          </label>
          <h4 className="small muted">CHỖ TRỐNG TRONG MẪU</h4>
          {formFields.filter(f => f.key !== "Cơ quan ban hành" && f.key !== "Đơn vị soạn thảo").map((f) => (
            <label className="field" key={f.key}>
              {f.label}
              {f.promptOnly ? " · câu lệnh AI" : ""}
              {f.uncertain ? " · cần kiểm tra" : ""}
              <textarea
                aria-label={f.label}
                rows={f.label.length > 40 ? 3 : 2}
                value={values[f.key] || ""}
                onChange={(e) => updateField(f.key, e.target.value)}
                placeholder={f.token}
              />
            </label>
          ))}
          <label className="field">
            Yêu cầu và dữ liệu bổ sung cho AI
            <textarea
              rows={4}
              value={context}
              onChange={(e) => {
                setContext(e.target.value);
                markChanged();
              }}
            />
          </label>
          <button className="btn primary w-full" onClick={make}>
            Tạo từ mẫu đã điền
          </button>
          <details className="composer-connection" open={showConnection} onToggle={e => setShowConnection(e.currentTarget.open)}>
            <summary>Kết nối AI</summary>
            <div className="space-y-3 mt-3">
              <p className="muted">
                API key chỉ giữ trong bộ nhớ trang. Nội dung được gửi tới nhà
                cung cấp khi bạn bấm nút AI.
              </p>
              <label className="field">
                Nhà cung cấp
                <select
                  value={connection.provider}
                  onChange={(e) =>
                    setConnection({ ...connection, provider: e.target.value })
                  }
                >
                  <option value="openai">OpenAI</option>
                  <option value="gemini">Google Gemini</option>
                </select>
              </label>
              <label className="field">
                Model
                <input
                  value={connection.model}
                  onChange={(e) =>
                    setConnection({ ...connection, model: e.target.value })
                  }
                  autoComplete="off"
                />
              </label>
              <label className="field">
                API key
                <input
                  type="password"
                  value={connection.key}
                  onChange={(e) =>
                    setConnection({ ...connection, key: e.target.value })
                  }
                  autoComplete="off"
                />
              </label>
            </div>
          </details>
          <button
            className="btn w-full"
            disabled={busy}
            onClick={() => void runAI("generate")}
          >
            Soạn bằng AI
          </button>
          <details>
            <summary>Câu lệnh đã điền</summary>
            <pre className="text-xs whitespace-pre-wrap mt-3">{prompt}</pre>
          </details>
        </section>
        <section id="studio-pane-draft" className={"pane pane-draft min-w-0 " + (pane === "draft" ? "on" : "")} aria-label="Bản thảo">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Bản thảo có thể chỉnh sửa</h3>
            <span className="muted">
              {dirty
                ? "Đã biên tập"
                : blocks.length
                  ? "Giữ bố cục mẫu"
                  : "Bản xem trước từ nội dung"}
            </span>
          </div>
          <textarea
            id="draft"
            className="!text-base !leading-relaxed min-h-[480px]"
            style={{ fontFamily: '"Times New Roman",serif' }}
            aria-label="Nội dung bản thảo"
            value={text}
            onChange={(e) => editDraft(e.target.value)}
          />
          <DocumentTableEditor blocks={blocks} disabled={dirty} change={changeTable} />
          <div className="actions">
            <button
              className="btn primary"
              disabled={busy}
              onClick={() => void exportWord()}
            >
              Tải Word (.docx)
            </button>
            <button
              className="btn"
              disabled={busy}
              onClick={async () => {
                const savingRevision = revision.current;
                setBusy(true);
                try {
                  const ok = await save({
                    values,
                    text,
                    context,
                    dirty,
                    blocks,
                    fieldRanges: ranges,
                  });
                  setMsg(
                    ok
                      ? "Đã lưu vào SQL Server."
                      : "Đã lưu tại trình duyệt, chờ đồng bộ.",
                  );
                  if (revision.current === savingRevision) setChanged(false);
                } catch (e) {
                  setMsg((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Lưu bản nháp
            </button>
            <button
              className="btn"
              onClick={() => {
                const ignored = source.model.ignored.map((r) => r.token);
                const missing = [
                  ...new Map(
                    [
                      ...ranges
                        .filter((r) => text.slice(r.start, r.end) === r.token)
                        .map((r) => ({ label: r.key })),
                      ...window.templateFields
                        .parse(text, { infer: !item.preview?.length })
                        .fields.filter(
                          (f) =>
                            !ignored.includes(f.token) &&
                            !ranges.some(
                              (r) => f.start < r.end && f.end > r.start,
                            ),
                        ),
                    ].map((f) => [f.label, f]),
                  ).values(),
                ];
                setMsg(
                  missing.length
                    ? "Còn " +
                    missing.length +
                    " ô cần kiểm tra: " +
                    missing.map((f) => f.label).join(", ")
                    : "Không tìm thấy ô trống được nhận diện. Hãy tự kiểm tra nội dung trước khi sử dụng.",
                );
              }}
            >
              Kiểm tra ô trống
            </button>
            <button
              className="btn"
              disabled={busy}
              onClick={() => void runAI("review")}
            >
              Rà soát bằng AI
            </button>
          </div>
          <p
            role="status"
            className="rounded-lg bg-pine-50 text-pine-800 px-3 py-2 text-sm min-h-9"
          >
            {msg}
          </p>
          {review && (
            <section className="panel">
              <h3 className="font-semibold mb-3">Góp ý từ AI</h3>
              <p className="whitespace-pre-wrap text-sm">{review}</p>
            </section>
          )}
          <p className="muted">
            Word từ mẫu giữ bảng và bố cục. Khi biên tập hoặc dùng AI, Word sử
            dụng nội dung trong ô bản thảo.
          </p>
        </section>
        <section id="studio-pane-paper" className={"pane " + (pane === "paper" ? "on" : "")} aria-label="Xem trước bố cục">
          <div className="pane-head"><h3>Xem bố cục mẫu đã điền</h3></div>
          <p className="small muted">Cập nhật ngay khi bạn điền thông tin. {dirty ? "Bản thảo đã biên tập; Word sử dụng nội dung trong ô bản thảo." : "Bố cục mẫu minh họa trước khi xuất Word."}</p>
          <div className="composer-paper">{blocks.length || text.trim() ? <Paper blocks={dirty ? [] : blocks} text={text} /> : <p className="muted">Chưa có nội dung để xem trước.</p>}</div>
        </section>
      </div>
    </Modal>
  );
}

