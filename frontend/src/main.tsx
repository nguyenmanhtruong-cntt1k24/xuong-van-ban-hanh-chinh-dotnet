/* Công dụng file: Khởi động React, nạp CSS và bộ nhận diện trường rồi gắn App vào phần tử root. */
/** Điểm khởi động: nạp CSS, bộ xử lý ô mẫu và gắn App vào HTML. */
import { createRoot } from "react-dom/client";
import "./utils/template-fields.js";
import "./styles/app.css";
import "./styles/legacy/styles.css";
import "./styles/legacy/auth.css";
import "./styles/legacy/admin.css";
import "./styles/legacy/workspace.css";
import "./styles/legacy/template-field-editor.css";
import "./styles/legacy/compat.css";
import "./styles/catalog.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
