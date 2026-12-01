/* Công dụng file: Khung hộp thoại dùng chung để mở nội dung trên giao diện hiện tại. */
/** Hộp thoại dùng chung: khóa cuộn nền, đóng bằng Escape hoặc bấm nền. */
import { useEffect, useRef, type ReactNode } from "react";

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
  const container = useRef<HTMLDivElement>(null);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const focusable = () => Array.from(container.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], summary, [tabindex="0"]') || []).filter(el => el.getClientRects().length > 0);
    const handler = (e: KeyboardEvent) => {
      if (document.querySelectorAll(".modal-backdrop").item(document.querySelectorAll(".modal-backdrop").length - 1) !== container.current) return;
      if (e.key === "Escape") { e.preventDefault(); closeRef.current(); }
      if (e.key === "Tab") {
        const items = focusable(), first = items[0], last = items.at(-1);
        if (!first || !last) return;
        if (e.shiftKey && (document.activeElement === first || !container.current?.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || !container.current?.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", handler);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    focusable()[0]?.focus();
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = old;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div
      ref={container}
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
