/* Công dụng file: Các lời gọi API quản trị mẫu, phiên bản, tài khoản, thẻ và đơn vị; chọn rõ GET/POST/PUT/DELETE. */
/** API quản trị: GET đọc; POST tạo/tác vụ; PUT sửa/khôi phục; DELETE xóa. */
import { http } from "./HttpClient";
import type { AdminData, Template, User } from "../types/models";

export type TemplateVersion = {
  version: number;
  item: Template;
  active: boolean;
  deleted: boolean;
  at: string;
  actor: string;
  action: string;
};
export type UserInput = {
  username: string;
  name: string;
  password: string;
  role: User["role"];
  active: boolean;
};
export type SaveResult = {
  saved: boolean;
  inserted?: number;
  skipped?: number;
};
export type AdminOperation = () => Promise<SaveResult>;
export type Classification = "tag" | "unit";

function update(
  method: "post" | "put" | "delete",
  kind: string,
  fields: object = {},
): Promise<SaveResult> {
  return http[method]("/api/admin", { kind, ...fields });
}

export const adminApi = {
  snapshot: (): Promise<AdminData> => http.get("/api/admin"),
  history: (id: string): Promise<{ versions: TemplateVersion[] }> =>
    http.post("/api/admin", { kind: "history", id }),
  exportContent: (): Promise<{ bundle: unknown }> =>
    http.post("/api/admin", { kind: "export-content" }),
  importContent: (bundle: unknown) =>
    update("post", "import-content", { bundle }),
  createTemplate: (template: Template) =>
    update("post", "create-template", template),
  updateTemplate: (template: Template, expectedVersion?: number) =>
    update("put", "template", { ...template, expectedVersion }),
  duplicateTemplate: (sourceId: string, id: string) =>
    update("post", "duplicate-template", { sourceId, id }),
  deleteTemplate: (id: string, expectedVersion?: number) =>
    update("delete", "delete-template", { id, expectedVersion }),
  restoreTemplate: (id: string, expectedVersion?: number) =>
    update("put", "restore-template", { id, expectedVersion }),
  restoreVersion: (id: string, version: number, expectedVersion?: number) =>
    update("put", "restore-version", { id, version, expectedVersion }),
  createClassification: (kind: Classification, name: string) =>
    update("post", "create-" + kind, { name }),
  renameClassification: (kind: Classification, id: number, name: string) =>
    update("put", "rename-" + kind, { id, name }),
  deleteClassification: (kind: Classification, id: number) =>
    update("delete", "delete-" + kind, { id }),
  mergeTags: (id: number, targetId: number) =>
    update("post", "merge-tag", { id, targetId }),
  splitTag: (id: number) => update("post", "split-tag", { id }),
  createUser: (user: UserInput) => update("post", "create-user", user),
  editUser: (id: number, user: UserInput) =>
    update("put", "edit-user", { id, ...user }),
  setUserActive: (id: number, role: User["role"], active: boolean) =>
    update("put", "user", { id, role, active }),
  deleteUser: (id: number) => update("delete", "delete-user", { id }),
};
