/* Công dụng file: Hiển thị bố cục văn bản từ các block; hỗ trợ văn bản thuần khi không có bố cục cấu trúc. */
/** Nhận các block văn bản và hiển thị bản xem trước bố cục giấy/bảng/chữ ký. */
import type { Block } from "../types/models";

function paperText(value: unknown) {
  return (Array.isArray(value) ? value.join("\n") : String(value ?? "")).split(/(\[[^\]\n]+\]|\{\{[^}\n]+\}\})/g).map((text, i) =>
    /^(\[|\{\{)/.test(text) ? <span className="ph" key={i}>{text}</span> : text,
  );
}

export function Paper({ blocks, text }: { blocks: Block[]; text?: string }) {
  // Mẫu tự thêm có thể chỉ có nội dung, không có các khối bố cục.
  const visibleBlocks: Block[] = blocks.length ? blocks : (text || "").split(/\r?\n/).map(line => ({
    k: /^\s*#{1,6}\s+/.test(line) ? "title" : "p",
    t: line.replace(/^\s*#{1,6}\s+/, "").replace(/\*\*([^*]+)\*\*/g, "$1") || "\u00a0",
  }));
  return (
    <div className="paper">
      {visibleBlocks.map((b, i) =>
        b.k === "table" ? (
          <table key={i}>
            <tbody>
              {b.rows?.map((r, j) => (
                <tr key={j}>
                  {r.map((c, k) => (
                    <td key={k}>{paperText(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : b.k === "head" ? (
          <div key={i}>
            <div className="head-grid">
              <p>{paperText([b.l1, b.l2].filter(Boolean).join("\n"))}</p>
              <p>
                {!b.nq && <>
                <b>{paperText(b.r1 || "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM")}</b>
                <br />
                {paperText(b.r2 || "Độc lập - Tự do - Hạnh phúc")}
                </>}
              </p>
            </div>
            <div className="head-grid">
              <p>{paperText(b.no)}</p>
              <p>
                <i>{paperText(b.dt)}</i>
              </p>
            </div>
            {Boolean(b.vv) && <p>{paperText(b.vv)}</p>}
            {Boolean(b.mk) && <p>{paperText(b.mk)}</p>}
          </div>
        ) : b.k === "sign" ? (
          <div key={i} className="sign-grid">
            <p>
              {paperText(((b.left as string[]) || [])
                .filter((x) => x !== "__gap__")
                .join("\n"))}
            </p>
            <p className="center">
              {paperText(((b.right as string[]) || [])
                .map((x) => (x === "__gap__" ? "\n\n" : x))
                .join("\n"))}
            </p>
          </div>
        ) : (
          <p
            key={i}
            className={
              ["title", "h", "cb"].includes(b.k)
                ? "center " + (b.k === "title" ? "tt" : b.k === "h" ? "h" : "ct b")
                : b.k === "note"
                  ? "note"
                  : b.k === "p" ? "pp" : "pl"
            }
          >
            {paperText(window.templateFields.blockText(b))}
          </p>
        ),
      )}
    </div>
  );
}
