/** Biểu tượng SVG tái sử dụng từ giao diện tham chiếu, không thêm thư viện icon. */
import icons from "../assets/catalog-icons.svg";

export function CatalogIcon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <svg className={"i " + className} aria-hidden="true">
      <use href={`${icons}#i-${name}`} />
    </svg>
  );
}
