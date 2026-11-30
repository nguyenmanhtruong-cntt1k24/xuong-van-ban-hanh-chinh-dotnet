/** Hộp thoại dùng chung: khóa cuộn nền, đóng bằng Escape hoặc bấm nền. */
import { useEffect, type ReactNode } from "react";

export function Modal({
  title,
  children,
  close,
  wide = false,
  kind = "default",
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
  kind?: "default" | "studio" | "settings";
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", handler);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = old;
    };
  }, [close]);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={
          "modal react-modal " + kind + " " + (wide ? "max-w-7xl" : "")
        }
      >
        <header className="modal-head">
          <h2 className="heading">{title}</h2>
          <button className="btn" onClick={close} autoFocus>
            Đóng ×
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
