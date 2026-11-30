/** Nhận các block văn bản và hiển thị bản xem trước bố cục giấy/bảng/chữ ký. */
import type { Block } from "../types/models";

export function Paper({ blocks }: { blocks: Block[] }) {
  return (
    <div className="paper">
      {blocks.map((b, i) =>
        b.k === "table" ? (
          <table key={i}>
            <tbody>
              {b.rows?.map((r, j) => (
                <tr key={j}>
                  {r.map((c, k) => (
                    <td key={k}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : b.k === "head" ? (
          <div key={i}>
            <div className="head-grid">
              <p>{[b.l1, b.l2].filter(Boolean).join("\n")}</p>
              <p>
                <b>{String(b.r1 || "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM")}</b>
                <br />
                {String(b.r2 || "Độc lập - Tự do - Hạnh phúc")}
              </p>
            </div>
            <div className="head-grid">
              <p>{String(b.no || "")}</p>
              <p>
                <i>{String(b.dt || "")}</i>
              </p>
            </div>
            {Boolean(b.vv) && <p>{String(b.vv)}</p>}
          </div>
        ) : b.k === "sign" ? (
          <div key={i} className="sign-grid">
            <p>
              {((b.left as string[]) || [])
                .filter((x) => x !== "__gap__")
                .join("\n")}
            </p>
            <p className="center">
              {((b.right as string[]) || [])
                .map((x) => (x === "__gap__" ? "\n\n" : x))
                .join("\n")}
            </p>
          </div>
        ) : (
          <p
            key={i}
            className={
              ["title", "h", "cb"].includes(b.k)
                ? "center"
                : b.k === "note"
                  ? "note"
                  : ""
            }
          >
            {window.templateFields.blockText(b)}
          </p>
        ),
      )}
    </div>
  );
}
