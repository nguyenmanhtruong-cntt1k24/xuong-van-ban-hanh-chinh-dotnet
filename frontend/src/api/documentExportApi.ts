/* Công dụng file: Gọi API xuất Word và nhận nội dung file dạng Blob. */
/** POST nội dung và block bố cục; nhận Blob DOCX để giao diện tải về. */
import { send } from "./HttpClient";
import type { Block } from "../types/models";

export type WordRequest = { text: string; blocks: Block[] | null };

export const documentExportApi = {
  async word(document: WordRequest): Promise<Blob> {
    return (await send<Blob>("POST", "/api/export", document, { responseType: "blob" })).data;
  },
};
