/* Công dụng file: Khung thư viện: nhận diện trường, phần giới thiệu, hướng dẫn và chân trang. */
/** Các phần bố cục của thư viện: đầu trang, giới thiệu, hướng dẫn và chân trang. */
import { useState, type ReactNode } from "react";
import { CatalogIcon as Icon } from "./CatalogIcon";
import { Paper } from "./DocumentPaper";
import { levels } from "../utils/ui";
import brand from "../assets/dhhp-brand.png";
import type { Block, Template } from "../types/models";
const quick = ["Quyết định", "Tờ trình", "Công văn", "Giấy mời", "Biên bản", "Viết hoa", "Ký số", "Lập hồ sơ"];

const heroDocument: Block[] = [
  { k: "head", l1: "ỦY BAN NHÂN DÂN THÀNH PHỐ HẢI PHÒNG", l2: "TRƯỜNG ĐẠI HỌC HẢI PHÒNG", no: "Số: [SỐ]/QĐ-ĐHHP", dt: "Hải Phòng, ngày [NGÀY] tháng [THÁNG] năm 2026" },
  { k: "title", t: "QUYẾT ĐỊNH" },
  { k: "cb", t: "Về việc thành lập Tổ công tác rà soát thể thức văn bản" },
  { k: "h", t: "HIỆU TRƯỞNG TRƯỜNG ĐẠI HỌC HẢI PHÒNG" },
  { k: "l", t: "Căn cứ Nghị định số 30/2020/NĐ-CP ngày 05 tháng 3 năm 2020 của Chính phủ về công tác văn thư;" },
  { k: "l", t: "Căn cứ [QUY CHẾ TỔ CHỨC VÀ HOẠT ĐỘNG CỦA TRƯỜNG];" },
  { k: "l", t: "Theo đề nghị của Chánh Văn phòng Trường." },
  { k: "h", t: "QUYẾT ĐỊNH:" },
  { k: "p", t: "Điều 1. Thành lập Tổ công tác rà soát thể thức văn bản của Trường Đại học Hải Phòng, gồm các ông (bà) có tên tại danh sách kèm theo." },
  { k: "p", t: "Điều 2. Tổ công tác rà soát thể thức, kỹ thuật trình bày văn bản trước khi trình ký theo Phụ lục I Nghị định 30/2020/NĐ-CP." },
  { k: "p", t: "Điều 3. Quyết định này có hiệu lực kể từ ngày ký. Chánh Văn phòng Trường, Trưởng các đơn vị và các ông (bà) có tên tại Điều 1 chịu trách nhiệm thi hành Quyết định này./." },
  { k: "sign", left: ["Nơi nhận:", "- Như Điều 3;", "- Ban Giám hiệu;", "- Lưu: VT, VP."], right: ["HIỆU TRƯỞNG", "__gap__", "[HỌ VÀ TÊN]"] },
];


export function CatalogHeader(p: { account: ReactNode; dark: boolean; toggleTheme: () => void; connect: () => void; aiConnected: boolean; scrolled: boolean }) {
  const [menu, setMenu] = useState(false);
  const scrolled = p.scrolled;
  return <>    <a className="skip" href="#thu-vien">Bỏ qua, đến thư viện câu lệnh</a>
    <div className="utility">
      <div className="wrap">
        <span className="motto">Khai phóng<i className="dot" />Phụng sự<i className="dot" />Nhân văn</span>
        <div className="util-links">
          <a href="https://dhhp.edu.vn" target="_blank" rel="noopener noreferrer" className="hide-sm">
            <Icon name="external" />dhhp.edu.vn</a>
          <a href="tel:0773171171" className="hide-sm">
            <Icon name="phone" />0773.171.171</a>
          <button className="theme-btn" onClick={p.toggleTheme} aria-label={p.dark ? "Chuyển giao diện sáng" : "Chuyển giao diện tối"}>
            <Icon name={p.dark ? "sun" : "moon"} />
            <span>Giao diện {p.dark ? "sáng" : "tối"}</span>
          </button>
          {p.account}
        </div>
      </div>
    </div>
    <header className={"site-header " + (scrolled ? "scrolled" : "")}>
      <div className="wrap hbar">
        <a className="brand" href="#top" aria-label="Trường Đại học Hải Phòng, về đầu trang">
          <img src={brand} alt="Trường Đại học Hải Phòng" />
        </a>
        <span className="brand-sep" aria-hidden="true" />
        <div className="product">
          <small>Thư viện Prompt</small>
          <b>Văn bản hành chính</b>
        </div>
        <nav className="mainnav" aria-label="Điều hướng chính">
          <a href="#thu-vien">Thư viện câu lệnh</a>
          <a href="#quy-trinh">Cách dùng</a>
          <a href="#nguyen-tac">Nguyên tắc</a>
        </nav>
        <button className="btn btn-white btn-sm ai-open" id="headerAi" onClick={p.connect} aria-label="Kết nối AI">
          <Icon name="spark" />
          <span className="ai-label">Kết nối AI</span>
          <span className={"ai-dot " + (p.aiConnected ? "on" : "")} />
        </button>
        <button className="btn btn-glass btn-sm btn-icon menu-btn" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-controls="catalog-menu" aria-label={menu ? "Đóng menu" : "Mở menu"}>
          <Icon name={menu ? "x" : "menu"} />
        </button>
      </div>
      <nav className={"mnav " + (menu ? "open" : "")} id="catalog-menu" aria-label="Menu">
        <div className="wrap" onClick={() => setMenu(false)}>
          <a href="#thu-vien">Thư viện câu lệnh</a>
          <a href="#quy-trinh">Cách dùng</a>
          <a href="#nguyen-tac">Nguyên tắc</a>
          <a href="https://dhhp.edu.vn" target="_blank" rel="noopener noreferrer">Cổng thông tin dhhp.edu.vn</a>
        </div>
      </nav>
    </header>
  </>;
}
export function CatalogIntro(p: { templates: Template[]; q: string; setQ: (q: string) => void; goSearch: () => void }) {
  const goSearch = p.goSearch;
  const categories = [...new Set(p.templates.map(t => t.cat))];
  const hero = p.templates.find(t => t.preview?.length);
  return <>      <section className="hero">
    <div className="wrap hero-grid">
      <div className="hero-copy">
        <p className="eyebrow">Trường Đại học Hải Phòng · Nghị định 30/2020/NĐ-CP</p>
        <h1>
          <span>Thư viện Prompt</span>
          <span className="accent">văn bản hành chính</span>
        </h1>
        <p className="lead">Câu lệnh mẫu kèm bản xem trước cho 29 loại văn bản hành chính, bản sao, phụ lục, văn bản điện tử theo Nghị định 30/2020/NĐ-CP về công tác văn thư: soạn thảo, kiểm tra thể thức, viết hoa, quản lý văn bản đi, đến, lập hồ sơ, nộp lưu, quản lý con dấu. Dành cho cán bộ, giảng viên, chuyên viên và văn thư Trường Đại học Hải Phòng.</p>
        <form className="hero-search" role="search" onSubmit={e => { e.preventDefault(); goSearch(); }}>
          <Icon name="search" />
          <input type="search" value={p.q} onChange={e => p.setQ(e.target.value)} placeholder="Tìm văn bản, mã hoặc nội dung…" aria-label="Tìm nhanh câu lệnh" autoComplete="off" />
          <kbd>/</kbd>
          <button className="go" type="submit">
            <Icon name="search" />
            <span>Tìm câu lệnh</span>
          </button>
        </form>
        <div className="quick">
          <span>Tìm nhanh:</span>{quick.map(q => <button key={q} onClick={() => { p.setQ(q); goSearch(); }}>{q}</button>)}</div>
        <dl className="facts">{[[p.templates.length, "câu lệnh mẫu"], [29, "loại văn bản"], [Object.keys(levels).length, "vai trò"], [categories.length, "mảng việc"]].map(([n, label]) => <div key={label}>
          <dt>{n}</dt>
          <dd>{label}</dd>
        </div>)}</dl>
        <p className="updated">
          <span>Cập nhật theo văn bản đến <b>tháng 10/2026</b>
          </span>
          <span>Dùng với <b>Claude · ChatGPT · Gemini</b>
          </span>
        </p>
      </div>
      <div className="hero-visual" aria-hidden="true">
        <div className="sheet sheet-back" />
        <div className="sheet sheet-front">
          <div className="sheet-scale">
            <Paper blocks={heroDocument} />
          </div>
        </div>
        <div className="float prompt-card">
          <div className="pc-head">
            <Icon name="spark" />Câu lệnh<span>{hero?.id || "QD-01"}</span>
          </div>
          <div className="pc-body">
            <b>Vai trò và nhiệm vụ</b>Bạn là chuyên viên của <mark className="fill">Trường Đại học Hải Phòng</mark>. Hãy soạn văn bản theo <mark className="ph">[NỘI DUNG CÔNG VIỆC]</mark>, đúng thể thức và thẩm quyền ban hành.</div>
        </div>
        <div className="float badge-card">
          <span className="ok">
            <Icon name="check" />
          </span>
          <div>
            <b>Đúng thể thức</b>
            <span>Phụ lục I · Nghị định 30/2020/NĐ-CP</span>
          </div>
        </div>
      </div>
    </div>
  </section>
    <section className="flow" id="quy-trinh" aria-labelledby="flowTitle">
      <div className="wrap">
        <div className="flow-card">
          <div className="flow-head">
            <p className="eyebrow">Cách dùng</p>
            <h2 id="flowTitle">Từ mẫu câu lệnh đến văn bản của bạn</h2>
            <p>Chọn một mẫu, điền thông tin, chỉnh sửa bản thảo và tải Word. Kết nối AI để soạn nội dung hoặc rà soát.</p>
          </div>
          <ol className="steps">
            <li>
              <span className="n">1</span>
              <b>Chọn vai trò và mảng việc</b>
              <span>Danh mục bên dưới lọc ra câu lệnh phù hợp.</span>
            </li>
            <li>
              <span className="n">2</span>
              <b>Điền cơ quan ban hành, đơn vị soạn thảo</b>
              <span>Hai thông tin này tự điền vào câu lệnh.</span>
            </li>
            <li>
              <span className="n">3</span>
              <b>Xem trước mẫu, sao chép, dán vào AI</b>
              <span>Điền các ô <mark>[VIẾT HOA]</mark>, dán tài liệu ở cuối câu lệnh.</span>
            </li>
            <li>
              <span className="n">4</span>
              <b>Soạn văn bản, tải Word</b>
              <span>Điền chỗ trống, soạn hoặc rà soát bằng AI, tải tệp .docx khổ A4.</span>
            </li>
          </ol>
        </div>
      </div>
    </section>
  </>;
}
export function CatalogGuidelines() {
  return <>      <section className="principles" id="nguyen-tac" aria-labelledby="prTitle">
    <div className="wrap">
      <div className="pr-head">
        <div>
          <p className="eyebrow">Sử dụng có trách nhiệm</p>
          <h2 id="prTitle">Bốn nguyên tắc khi dùng</h2>
        </div>
        <p>AI hỗ trợ dựng khung và rà soát. Người soạn thảo, người kiểm tra và người ký vẫn quyết định nội dung.</p>
      </div>
      <div className="pr-grid">
        <article className="pr warn">
          <div className="ic">
            <Icon name="shield" />
          </div>
          <h3>Không đưa tài liệu mật, dữ liệu cá nhân vào AI công cộng.</h3>
          <p>Văn bản có nội dung bí mật nhà nước tuyệt đối không soạn bằng AI hay trên máy tính kết nối mạng (Luật Bảo vệ bí mật nhà nước số 117/2025/QH15); hồ sơ nhân sự, đơn thư, thông tin công dân phải ẩn danh trước khi nhập. Chỉ dùng công cụ AI được cơ quan cho phép.</p>
        </article>
        <article className="pr">
          <div className="ic">
            <Icon name="book" />
          </div>
          <h3>Thể thức theo Nghị định 30/2020/NĐ-CP.</h3>
          <p>Phụ lục I quy định thể thức, kỹ thuật trình bày; Phụ lục II viết hoa; Phụ lục III chữ viết tắt và mẫu; Phụ lục IV, V, VI quản lý văn bản, lập hồ sơ, hệ thống điện tử. Văn bản quy phạm pháp luật theo Luật Ban hành văn bản quy phạm pháp luật; văn bản của Đảng theo Hướng dẫn 05-HD/VPTW năm 2026; thời hạn nộp lưu hồ sơ theo Luật Lưu trữ năm 2024.</p>
        </article>
        <article className="pr">
          <div className="ic">
            <Icon name="eye" />
          </div>
          <h3>Bản xem trước chỉ minh họa bố cục.</h3>
          <p>Chữ xanh là ô cần điền. Ghi tên cơ quan theo tổ chức bộ máy sau sắp xếp năm 2025; đối chiếu quy chế công tác văn thư, bảng chữ viết tắt do người đứng đầu cơ quan quy định.</p>
        </article>
        <article className="pr">
          <div className="ic">
            <Icon name="pen" />
          </div>
          <h3>Người ký chịu trách nhiệm.</h3>
          <p>AI chỉ dựng khung, rà soát, gợi ý; nội dung, căn cứ, thẩm quyền ký do người soạn thảo, người kiểm tra và người ký quyết định. Rà lại căn cứ pháp lý còn hiệu lực trước khi trình.</p>
        </article>
      </div>
      <p className="disclaimer">
        <Icon name="alert" />
        <span>Tài liệu tham khảo phục vụ công việc chuyên môn. Người sử dụng chịu trách nhiệm rà soát nội dung, căn cứ và thể thức trước khi dùng.</span>
      </p>
    </div>
  </section>
  </>;
}
export function CatalogFooter(p: { connect: () => void }) {
  return <>    <footer className="site-footer">
    <div className="wrap ft-grid">
      <div className="ft-brand">
        <img src={brand} alt="Trường Đại học Hải Phòng" />
        <p className="ft-motto">Khai phóng · Phụng sự · Nhân văn</p>
        <p>Thư viện Prompt văn bản hành chính: câu lệnh mẫu, bản xem trước và khung soạn thảo theo Nghị định 30/2020/NĐ-CP, phục vụ cán bộ, giảng viên, chuyên viên và văn thư của Trường.</p>
      </div>
      <div>
        <h4>Liên hệ</h4>
        <ul className="ft-list">
          <li>
            <Icon name="pin" />
            <span>171 Phan Đăng Lưu, Hải Phòng</span>
          </li>
          <li>
            <Icon name="phone" />
            <span>Hotline: <a href="tel:0773171171">0773.171.171</a> · <a href="tel:0398171171">0398.171.171</a>
            </span>
          </li>
          <li>
            <Icon name="mail" />
            <a href="mailto:info@dhhp.edu.vn">info@dhhp.edu.vn</a>
          </li>
        </ul>
      </div>
      <div>
        <h4>Liên kết</h4>
        <ul className="ft-list">
          <li>
            <Icon name="external" />
            <a href="https://dhhp.edu.vn" target="_blank" rel="noopener noreferrer">Cổng thông tin dhhp.edu.vn</a>
          </li>
          <li>
            <Icon name="grid" />
            <a href="#thu-vien">Thư viện câu lệnh</a>
          </li>
          <li>
            <Icon name="shield" />
            <a href="#nguyen-tac">Nguyên tắc khi dùng AI</a>
          </li>
          <li>
            <Icon name="plug" />
            <button className="footer-ai" onClick={p.connect}>Kết nối AI</button>
          </li>
        </ul>
      </div>
    </div>
    <div className="ft-bottom">
      <div className="wrap">
        <span>© 2026 Trường Đại học Hải Phòng</span>
        <span>Cập nhật theo văn bản đến tháng 10/2026</span>
      </div>
    </div>
  </footer>
  </>;
}
