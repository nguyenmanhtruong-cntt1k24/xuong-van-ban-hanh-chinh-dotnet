/* Công dụng file: Hiển thị các thẻ phân loại của một mẫu văn bản. */
import type { Template } from "../types/models";
import { templateTags } from "../utils/catalogTags";

export function TemplateTags({ item }: { item: Template }) {
  return <span className="template-tags" aria-label="Thẻ của mẫu">
    {templateTags(item).map(tag => <span className="template-tag" key={tag}>{tag}</span>)}
  </span>;
}
