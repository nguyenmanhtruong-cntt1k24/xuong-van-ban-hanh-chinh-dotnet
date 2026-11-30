/** Soạn một mẫu: điền ô, sửa bản nháp, gọi AI và xuất DOCX; lưu qua callback save. */
import { useState, useMemo } from "react";
import { Modal } from "./Modal";
import { Paper } from "./DocumentPaper";
import { aiApi, type AIMode, type AIConnection } from "../api/aiApi";
import { documentExportApi } from "../api/documentExportApi";
import { download } from "../utils/ui";
import type { Block, Template, Draft, Range } from "../types/models";

function fillBlocks(
  blocks: Block[],
  values: Record<string, string>,
  infer: boolean,
): Block[] {
  const fill = (o: unknown): unknown =>
    typeof o === "string"
      ? window.templateFields.fill(
          window.templateFields.parse(o, { infer }),
          values,
        ).text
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
  connection,
  setConnection,
  close,
  save,
}: {
  item: Template;
  saved?: Draft;
  agency: string;
  department: string;
  connection: AIConnection;
  setConnection: (v: AIConnection) => void;
  close: () => void;
  save: (d: Draft) => Promise<boolean>;
}) {
  const source = useMemo(() => window.templateFields.source(item), [item]);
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
  const [ranges, setRanges] = useState<Range[]>(
    saved?.fieldRanges?.length
      ? saved.fieldRanges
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
  function updateField(key: string, value: string) {
    const nextValues = { ...values, [key]: value };
    setValues(nextValues);
    setChanged(true);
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
    setText(nextText);
    setRanges(nextRanges);
    setBlocks(fillBlocks(source.blocks, nextValues, !item.preview?.length));
    if (
      !nextRanges.some((r) => r.key === key) &&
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
    setChanged(true);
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
    setChanged(true);
    setMsg("Đã tạo bản thảo từ mẫu.");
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
        setChanged(true);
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
      <div className="studio-body">
        <section className="p-5 space-y-4 border-r border-slate-200 bg-slate-50/70">
          <h3 className="font-semibold">Thông tin văn bản</h3>
          <p className="muted">
            Điền các ô của mẫu. Các ô chưa điền sẽ được giữ nguyên.
          </p>
          {source.fields.map((f) => (
            <label className="field" key={f.key}>
              {f.label}
              {f.promptOnly ? " · câu lệnh AI" : ""}
              {f.uncertain ? " · cần kiểm tra" : ""}
              <textarea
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
                setChanged(true);
              }}
            />
          </label>
          <button className="btn primary w-full" onClick={make}>
            Tạo từ mẫu đã điền
          </button>
          <details className="panel !p-3">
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
        <section className="p-5 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Bản thảo có thể chỉnh sửa</h3>
            <span className="muted">
              {dirty
                ? "Đã biên tập"
                : blocks.length
                  ? "Giữ bố cục mẫu"
                  : "Chưa tạo mẫu"}
            </span>
          </div>
          <textarea
            className="!text-base !leading-relaxed min-h-[480px]"
            style={{ fontFamily: '"Times New Roman",serif' }}
            aria-label="Nội dung bản thảo"
            value={text}
            onChange={(e) => editDraft(e.target.value)}
          />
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
                  setChanged(false);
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
          <details>
            <summary>Xem bố cục mẫu đã điền</summary>
            <div className="border border-slate-200 mt-3 overflow-x-auto">
              {blocks.length ? (
                <Paper blocks={blocks} />
              ) : (
                <p className="p-4 muted">Bấm Tạo từ mẫu để xem bố cục.</p>
              )}
            </div>
          </details>
          <p className="muted">
            Word từ mẫu giữ bảng và bố cục. Khi biên tập hoặc dùng AI, Word sử
            dụng nội dung trong ô bản thảo.
          </p>
        </section>
      </div>
    </Modal>
  );
}
