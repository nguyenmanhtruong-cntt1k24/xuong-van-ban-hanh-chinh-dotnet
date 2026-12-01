/* Công dụng file: Giao diện sửa ô bảng và thêm dòng/cột trong vùng bản thảo. */
import type { Block } from "../types/models";
import { appendTableColumn, appendTableRow } from "../utils/documentTables";

export function DocumentTableEditor({ blocks, disabled, change }: {
  blocks: Block[];
  disabled: boolean;
  change: (index: number, rows: string[][]) => void;
}) {
  const tables = blocks.map((block, index) => ({ block, index })).filter(({ block }) => block.k === "table");
  if (!tables.length) return null;
  return <section className="document-table-editor" aria-label="Chỉnh sửa bảng">
    <h3>Chỉnh sửa bảng</h3>
    {disabled && <p className="small muted">Bản thảo đã sửa trực tiếp. Dùng “Tạo từ mẫu đã điền” để khôi phục bảng trước khi chỉnh sửa dòng, cột.</p>}
    {tables.map(({ block, index }, number) => {
      const rows = block.rows || [];
      return <fieldset key={index} disabled={disabled} className="document-table-fieldset">
        <legend>Bảng {number + 1}</legend>
        <div className="actions">
          <button type="button" className="btn" onClick={() => change(index, appendTableRow(rows))}>+ Thêm dòng</button>
          <button type="button" className="btn" onClick={() => change(index, appendTableColumn(rows))}>+ Thêm cột</button>
        </div>
        <div className="document-table-scroll">
          <table><tbody>{rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}>
            <textarea rows={2} aria-label={`Bảng ${number + 1}, dòng ${r + 1}, cột ${c + 1}`} value={cell} onChange={e => change(index, rows.map((cells, ri) => ri === r ? cells.map((value, ci) => ci === c ? e.target.value : value) : [...cells]))} />
          </td>)}</tr>)}</tbody></table>
        </div>
      </fieldset>;
    })}
  </section>;
}
