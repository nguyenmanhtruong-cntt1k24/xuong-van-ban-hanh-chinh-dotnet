/* Công dụng file: Thêm dòng/cột và giữ các ô bảng đã sửa khi người dùng thay đổi trường ngoài bảng. */
import type { Block } from "../types/models";

/** Giữ các ô người dùng đã sửa và các dòng/cột thêm khi điền trường khác. */
export function preserveTableEdits(previousBase: Block[], current: Block[], nextBase: Block[]): Block[] {
  return nextBase.map((block, index) => {
    if (block.k !== "table" || current[index]?.k !== "table") return block;
    const before = previousBase[index]?.rows || [];
    const edited = current[index].rows || [];
    const next = block.rows || [];
    return { ...block, rows: edited.map((row, r) => row.map((cell, c) =>
      before[r]?.[c] !== undefined && cell === before[r][c] ? (next[r]?.[c] ?? cell) : cell,
    )) };
  });
}

export function appendTableRow(rows: string[][]): string[][] {
  return [...rows.map(row => [...row]), Array.from({ length: Math.max(1, ...rows.map(row => row.length)) }, () => "")];
}

export function appendTableColumn(rows: string[][]): string[][] {
  const width = Math.max(0, ...rows.map(row => row.length));
  return (rows.length ? rows : [[]]).map(row => [...Array.from({ length: width }, (_, c) => row[c] || ""), ""]);
}
