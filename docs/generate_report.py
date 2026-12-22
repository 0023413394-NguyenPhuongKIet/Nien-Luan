import os
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.enum.section import WD_SECTION
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

LOGO_PATH = r"d:\NienLuan\frontend\public\logo-dthu.jpg"
IMG_DIR = r"d:\NienLuan\docs\images"
OUTPUT_PATH = r"d:\NienLuan\Bao_Cao_Nien_Luan_NguyenPhuongKiet_0023413394.docx"


def set_run_font(run, size_pt=13, bold=False, italic=False, color=None):
    run.font.name = "Times New Roman"
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = color if color else RGBColor(0, 0, 0)
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    rFonts.set(qn("w:ascii"), "Times New Roman")
    rFonts.set(qn("w:hAnsi"), "Times New Roman")
    rFonts.set(qn("w:cs"), "Times New Roman")
    rFonts.set(qn("w:eastAsia"), "Times New Roman")


def configure_section(section, double_border=False):
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(3.0)
    section.top_margin = Cm(2.0)
    section.right_margin = Cm(2.0)
    section.bottom_margin = Cm(2.0)

    sectPr = section._sectPr
    existing = sectPr.find(qn("w:pgBorders"))
    if existing is not None:
        sectPr.remove(existing)

    if double_border:
        pgBorders = parse_xml(
            f'<w:pgBorders {nsdecls("w")} w:offsetFrom="page">'
            '  <w:top w:val="double" w:sz="12" w:space="24" w:color="000000"/>'
            '  <w:left w:val="double" w:sz="12" w:space="24" w:color="000000"/>'
            '  <w:bottom w:val="double" w:sz="12" w:space="24" w:color="000000"/>'
            '  <w:right w:val="double" w:sz="12" w:space="24" w:color="000000"/>'
            "</w:pgBorders>"
        )
        sectPr.append(pgBorders)


def add_page_number_footer(section, start_at_one=False):
    section.footer.is_linked_to_previous = False
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)

    run_begin = p.add_run()
    set_run_font(run_begin, size_pt=12)
    run_begin._r.append(parse_xml(r'<w:fldChar %s w:fldCharType="begin"/>' % nsdecls("w")))

    run_instr = p.add_run()
    set_run_font(run_instr, size_pt=12)
    run_instr._r.append(parse_xml(r'<w:instrText %s xml:space="preserve"> PAGE </w:instrText>' % nsdecls("w")))

    run_sep = p.add_run()
    set_run_font(run_sep, size_pt=12)
    run_sep._r.append(parse_xml(r'<w:fldChar %s w:fldCharType="separate"/>' % nsdecls("w")))

    run_val = p.add_run("1")
    set_run_font(run_val, size_pt=12)

    run_end = p.add_run()
    set_run_font(run_end, size_pt=12)
    run_end._r.append(parse_xml(r'<w:fldChar %s w:fldCharType="end"/>' % nsdecls("w")))

    if start_at_one:
        sectPr = section._sectPr
        pgNumType = sectPr.find(qn("w:pgNumType"))
        if pgNumType is None:
            pgNumType = OxmlElement("w:pgNumType")
            sectPr.append(pgNumType)
        pgNumType.set(qn("w:start"), "1")


def clear_footer(section):
    section.footer.is_linked_to_previous = False
    for p in section.footer.paragraphs:
        p.text = ""


def add_p(
    doc,
    text="",
    size=13,
    bold=False,
    italic=False,
    align=WD_ALIGN_PARAGRAPH.JUSTIFY,
    space_before=0,
    space_after=6,
    line_spacing=1.3,
    first_line_indent=None,
):
    p = doc.add_paragraph()
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line_spacing
    if first_line_indent is not None:
        pf.first_line_indent = Cm(first_line_indent)
    if text:
        r = p.add_run(text)
        set_run_font(r, size_pt=size, bold=bold, italic=italic)
    return p


def add_bullet(doc, lead_bold, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf = p.paragraph_format
    pf.left_indent = Cm(0.8)
    pf.first_line_indent = Cm(-0.4)
    pf.space_before = Pt(0)
    pf.space_after = Pt(5)
    pf.line_spacing = 1.3
    r_bullet = p.add_run("-  ")
    set_run_font(r_bullet, size_pt=13)
    if lead_bold:
        r_lead = p.add_run(lead_bold)
        set_run_font(r_lead, size_pt=13, bold=True)
    r_txt = p.add_run(text)
    set_run_font(r_txt, size_pt=13)
    return p


def add_part_header(doc, title):
    add_p(doc, title.upper(), size=14, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=6, space_after=2)
    add_p(doc, "--- oOo ---", size=13, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0, space_after=12)


def add_chapter_title(doc, title):
    add_p(doc, title.upper(), size=14, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=12, space_after=10)


def add_heading_1(doc, title):
    add_p(doc, title, size=14, bold=True, align=WD_ALIGN_PARAGRAPH.LEFT, space_before=10, space_after=6)


def add_heading_2(doc, title):
    add_p(doc, title, size=13, bold=True, align=WD_ALIGN_PARAGRAPH.LEFT, space_before=7, space_after=4)


def add_figure(doc, filename, caption, width_cm=15.5):
    path = os.path.join(IMG_DIR, filename)
    if not os.path.exists(path):
        add_p(doc, f"[Thiếu hình: {filename}]", italic=True, align=WD_ALIGN_PARAGRAPH.CENTER)
        return
    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_img.paragraph_format.space_before = Pt(6)
    p_img.paragraph_format.space_after = Pt(3)
    p_img.paragraph_format.keep_with_next = True
    r_img = p_img.add_run()
    r_img.add_picture(path, width=Cm(width_cm))

    # Tên hình đặt BÊN DƯỚI hình ảnh theo đúng quy định trình bày
    add_p(
        doc,
        caption,
        size=12,
        bold=False,
        italic=True,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        space_before=0,
        space_after=8,
        line_spacing=1.2,
    )


def add_styled_table(doc, caption, headers, rows, col_widths_cm=None, font_size=11.5):
    # Tên bảng đặt BÊN TRÊN bảng biểu theo đúng quy định trình bày
    add_p(
        doc,
        caption,
        size=12.5,
        bold=True,
        italic=True,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        space_before=6,
        space_after=3,
        line_spacing=1.2,
    )

    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"

    # Header
    hdr_cells = table.rows[0].cells
    for idx, h_text in enumerate(headers):
        cell = hdr_cells[idx]
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        cell._tc.get_or_add_tcPr().append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="E0F2FE"/>'))
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(3)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.15
        r = p.add_run(h_text)
        set_run_font(r, size_pt=font_size, bold=True)

    # Data
    for r_idx, row_data in enumerate(rows):
        row_cells = table.rows[r_idx + 1].cells
        for c_idx, val in enumerate(row_data):
            cell = row_cells[c_idx]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT if c_idx in (0, len(headers) - 1) and len(headers) >= 4 else (
                WD_ALIGN_PARAGRAPH.CENTER if c_idx == 0 else WD_ALIGN_PARAGRAPH.LEFT
            )
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.15
            r = p.add_run(str(val))
            set_run_font(r, size_pt=font_size)

    if col_widths_cm:
        for row in table.rows:
            for idx, w in enumerate(col_widths_cm):
                row.cells[idx].width = Cm(w)

    add_p(doc, "", size=6, space_before=0, space_after=4)
    return table


def build_cover_page(doc, is_sub_cover=False):
    add_p(doc, "TRƯỜNG ĐẠI HỌC ĐỒNG THÁP", size=14, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=4, space_after=2, line_spacing=1.2)
    add_p(doc, "KHOA CÔNG NGHỆ VÀ KỸ THUẬT", size=14, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0, space_after=12, line_spacing=1.2)

    if os.path.exists(LOGO_PATH):
        p_img = doc.add_paragraph()
        p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_img.paragraph_format.space_before = Pt(4)
        p_img.paragraph_format.space_after = Pt(18)
        p_img.add_run().add_picture(LOGO_PATH, width=Cm(3.5))

    add_p(doc, "0023413394 – NGUYỄN PHƯƠNG KIỆT", size=14, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=10, space_after=26)
    add_p(doc, "NIÊN LUẬN CƠ SỞ NGÀNH", size=16, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=6, space_after=18)
    add_p(
        doc,
        "XÂY DỰNG WEBSITE CHIA SẺ KIẾN THỨC NGÀNH\nCÔNG NGHỆ THÔNG TIN (IT-HUB)",
        size=17, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=6, space_after=8,
    )
    add_p(doc, "Mã số đề tài: NL-CNTT-2026", size=13, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0, space_after=36)

    p_major = add_p(doc, "", size=13, align=WD_ALIGN_PARAGRAPH.LEFT, space_before=18, space_after=6)
    p_major.paragraph_format.left_indent = Cm(3.0)
    set_run_font(p_major.add_run("NGÀNH: CÔNG NGHỆ THÔNG TIN"), size_pt=13)

    p_cls = add_p(doc, "", size=13, align=WD_ALIGN_PARAGRAPH.LEFT, space_before=0, space_after=24 if is_sub_cover else 48)
    p_cls.paragraph_format.left_indent = Cm(3.0)
    set_run_font(p_cls.add_run("LỚP: ĐHCNTT23A-CS"), size_pt=13)

    if is_sub_cover:
        p_gv = add_p(doc, "", size=13, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=10, space_after=36)
        set_run_font(p_gv.add_run("Giảng viên hướng dẫn: "), size_pt=13, bold=True)
        set_run_font(p_gv.add_run("..........................................................."), size_pt=13)

    add_p(doc, "Đồng Tháp, tháng 12 năm 2026", size=13, italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=24, space_after=0)


def main():
    doc = Document()

    normal_style = doc.styles["Normal"]
    normal_style.font.name = "Times New Roman"
    normal_style.font.size = Pt(13)
    rPr = normal_style._element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    rFonts.set(qn("w:ascii"), "Times New Roman")
    rFonts.set(qn("w:hAnsi"), "Times New Roman")
    rFonts.set(qn("w:cs"), "Times New Roman")
    rFonts.set(qn("w:eastAsia"), "Times New Roman")

    # ==========================================================
    # SECTION 0 & 1: TRANG BÌA CHÍNH & BÌA PHỤ (Không số trang)
    # ==========================================================
    sec0 = doc.sections[0]
    configure_section(sec0, double_border=True)
    clear_footer(sec0)
    build_cover_page(doc, is_sub_cover=False)

    sec1 = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_section(sec1, double_border=True)
    clear_footer(sec1)
    build_cover_page(doc, is_sub_cover=True)

    # ==========================================================
    # SECTION 2: CÁC TRANG ĐẦU (Không đánh số trang)
    # ==========================================================
    sec2 = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_section(sec2, double_border=False)
    clear_footer(sec2)

    # Lời cảm ơn
    add_part_header(doc, "LỜI CẢM ƠN")
    add_p(
        doc,
        "Để hoàn thành đề tài Niên luận cơ sở ngành với chủ đề “Xây dựng website chia sẻ kiến thức ngành Công nghệ thông tin (IT-Hub)”, em xin gửi lời cảm ơn chân thành đến Ban Giám hiệu Trường Đại học Đồng Tháp cùng quý Thầy, Cô Khoa Công nghệ và Kỹ thuật đã tận tình giảng dạy, truyền đạt những kiến thức nền tảng quý báu trong suốt thời gian học tập tại trường.",
        first_line_indent=1.0,
    )
    add_p(
        doc,
        "Em xin bày tỏ lòng biết ơn sâu sắc đến Giảng viên hướng dẫn đã trực tiếp định hướng, góp ý chuyên môn và tạo điều kiện thuận lợi để em hoàn thiện từ khâu phân tích nghiệp vụ, thiết kế cơ sở dữ liệu đến lập trình hoàn chỉnh hệ thống và viết báo cáo.",
        first_line_indent=1.0,
    )
    add_p(
        doc,
        "Mặc dù đã cố gắng hoàn thiện đề tài một cách chỉn chu nhất, nhưng do thời gian và kinh nghiệm thực tế còn hạn chế, báo cáo khó tránh khỏi những thiếu sót nhất định. Em rất mong nhận được những ý kiến đóng góp quý báu từ quý Thầy, Cô để đề tài ngày càng hoàn thiện hơn.",
        first_line_indent=1.0,
    )
    add_p(
        doc,
        "Đồng Tháp, tháng 12 năm 2026\nSinh viên thực hiện\nNguyễn Phương Kiệt",
        size=13, italic=True, align=WD_ALIGN_PARAGRAPH.RIGHT, space_before=12, space_after=12,
    )

    doc.add_page_break()

    # Lời dẫn (Tóm tắt)
    add_part_header(doc, "LỜI DẪN (TÓM TẮT ĐỀ TÀI)")
    add_p(
        doc,
        "Trong bối cảnh ngành Công nghệ thông tin (CNTT) thay đổi nhanh chóng, sinh viên thường gặp khó khăn khi tìm kiếm nguồn tài liệu học tập đáng tin cậy, nơi thảo luận lỗi lập trình hoặc tra cứu kinh nghiệm đồ án tập trung. Các mạng xã hội phổ biến hiện nay thường làm trôi bài viết và thiếu công cụ hỗ trợ mã nguồn (code block), đánh dấu lời giải hay nhất hay kiểm duyệt học thuật từ giảng viên.",
        first_line_indent=1.0,
    )
    add_p(
        doc,
        "Đề tài “Xây dựng website chia sẻ kiến thức ngành Công nghệ thông tin (IT-Hub)” hướng tới xây dựng một nền tảng web cộng đồng học thuật thu nhỏ kết hợp mô hình blog kỹ thuật (tương tự Viblo, Medium) và hệ thống hỏi đáp (tương tự Stack Overflow), dành cho Sinh viên, Giảng viên và người quan tâm đến CNTT.",
        first_line_indent=1.0,
    )
    add_p(
        doc,
        "Hệ thống được phát triển bằng các công nghệ hiện đại gồm ReactJS, TypeScript, Tailwind CSS ở phía giao diện; Node.js (Express + TypeScript), Prisma ORM, JWT và Swagger ở phía máy chủ; PostgreSQL 16 làm hệ quản trị cơ sở dữ liệu. Ngoài các chức năng cốt lõi (đăng bài Markdown đính kèm nhiều ảnh, chỉnh sửa bài viết, hỏi đáp có Best Answer, kho tài liệu xem trước PDF/DOCX/TXT trực tiếp, bình chọn tính điểm uy tín), dự án còn tích hợp Dashboard quản trị tách biệt (duyệt bài, quản lý tài khoản, thống kê biểu đồ dữ liệu thật, Import/Export Excel) và Trợ lý AI CNTT sử dụng kho 500 câu hỏi mẫu kết hợp bộ nhớ đệm trên PostgreSQL giúp tối ưu chi phí token.",
        first_line_indent=1.0,
    )

    doc.add_page_break()

    # Mục lục
    add_part_header(doc, "MỤC LỤC")
    toc_items = [
        ("PHẦN MỘT: MỞ ĐẦU", True),
        ("   1. Đặt vấn đề", False),
        ("   2. Ý nghĩa lý thuyết, thực tiễn của đề tài", False),
        ("   3. Mục tiêu của đề tài", False),
        ("   4. Phạm vi của đề tài", False),
        ("   5. Các phương pháp nghiên cứu", False),
        ("   6. Kế hoạch thực hiện đề tài", False),
        ("PHẦN HAI: NỘI DUNG", True),
        ("   CHƯƠNG 1: CƠ SỞ LÝ THUYẾT", True),
        ("      1. Các công trình liên quan", False),
        ("      2. Một số lý thuyết ứng dụng trong việc xây dựng chương trình", False),
        ("   CHƯƠNG 2: XÂY DỰNG CHƯƠNG TRÌNH", True),
        ("      1. Đặc tả hệ thống và phân quyền người dùng", False),
        ("      2. Mô hình quan niệm dữ liệu (Conceptual ERD)", False),
        ("      3. Mô hình luận lý (Logical Schema)", False),
        ("      4. Mô hình vật lý (Đặc tả chi tiết 13 bảng PostgreSQL)", False),
        ("      5. Mô hình liên kết dữ liệu (Physical Relations)", False),
        ("      6. Mô hình xử lý thông tin (DFD & Luồng Trợ lý AI)", False),
        ("      7. Các giải thuật, mô-đun xử lý tiêu biểu & Công cụ sử dụng", False),
        ("      8. Giới thiệu các giao diện chính của chương trình", False),
        ("PHẦN BA: KẾT LUẬN", True),
        ("   1. Kết quả đạt được", False),
        ("   2. Hạn chế", False),
        ("   3. Hướng phát triển", False),
        ("GHI CHÚ CÁC THUẬT NGỮ", True),
        ("TÀI LIỆU THAM KHẢO", True),
        ("PHỤ LỤC", True),
    ]
    for item_text, is_b in toc_items:
        add_p(doc, item_text, size=12.5, bold=is_b, align=WD_ALIGN_PARAGRAPH.LEFT, space_before=1, space_after=3, line_spacing=1.2)

    doc.add_page_break()

    # Danh mục hình
    add_part_header(doc, "DANH MỤC HÌNH")
    figs_list = [
        "Hình 1: Sơ đồ ca sử dụng hệ thống IT-Hub (Use Case Diagram)",
        "Hình 2: Sơ đồ thực thể mối quan hệ (Conceptual ERD)",
        "Hình 3: Sơ đồ thiết kế quan hệ luận lý (Logical Schema)",
        "Hình 4: Sơ đồ liên kết khóa ngoại vật lý (Physical Database Relations)",
        "Hình 5: Sơ đồ luồng dữ liệu ngữ cảnh (Context DFD - Level 0)",
        "Hình 6: Sơ đồ luồng dữ liệu mức 0 (DFD Level 0)",
        "Hình 7: Sơ đồ luồng xử lý Trợ lý AI 3 tầng & Smart Cache",
        "Hình 8: Giao diện Trang chủ & Tin tức cộng đồng (IT-Hub)",
        "Hình 9: Giao diện Chi tiết bài viết & Bình chọn Upvote/Downvote",
        "Hình 10: Giao diện Kho tài liệu học tập CNTT (Hỗ trợ xem trước PDF/DOCX)",
        "Hình 11: Giao diện Trợ lý hỏi đáp kiến thức CNTT (Kho 500 câu & AI)",
        "Hình 12: Giao diện Đăng nhập hệ thống IT-Hub",
        "Hình 13: Giao diện Đăng ký tài khoản Sinh viên mới",
    ]
    for f_item in figs_list:
        add_p(doc, f_item, size=13, align=WD_ALIGN_PARAGRAPH.LEFT, space_before=2, space_after=5, line_spacing=1.25)

    doc.add_page_break()

    # Danh mục bảng
    add_part_header(doc, "DANH MỤC BẢNG")
    tables_list = [
        "Bảng 1: Kế hoạch thực hiện đề tài niên luận trong 5 giai đoạn",
        "Bảng 2: Ma trận phân quyền người dùng (RBAC) trong hệ thống IT-Hub",
        "Bảng 3.1: Cấu trúc bảng users (Lưu thông tin tài khoản người dùng)",
        "Bảng 3.2: Cấu trúc bảng categories (Lưu danh mục chuyên mục CNTT)",
        "Bảng 3.3: Cấu trúc bảng tags (Lưu danh mục thẻ công nghệ)",
        "Bảng 3.4: Cấu trúc bảng post_tags (Liên kết nhiều-nhiều bài viết và thẻ)",
        "Bảng 3.5: Cấu trúc bảng posts (Lưu bài viết Blog và câu hỏi Q&A)",
        "Bảng 3.6: Cấu trúc bảng comments (Lưu bình luận và trả lời lồng nhau)",
        "Bảng 3.7: Cấu trúc bảng documents (Lưu tài liệu học tập)",
        "Bảng 3.8: Cấu trúc bảng votes (Lưu lượt Upvote/Downvote)",
        "Bảng 3.9: Cấu trúc bảng bookmarks (Lưu bài viết yêu thích)",
        "Bảng 3.10: Cấu trúc bảng reports (Lưu báo cáo vi phạm)",
        "Bảng 3.11: Cấu trúc bảng notifications (Lưu thông báo tương tác)",
        "Bảng 3.12: Cấu trúc bảng ai_knowledge_base (Kho 500+ câu hỏi & Cache AI)",
        "Bảng 3.13: Cấu trúc bảng ai_post_cache (Cache tóm tắt bài viết AI)",
        "Bảng 4: Tổng hợp công cụ và thư viện sử dụng trong dự án",
        "Bảng 5: Danh sách tài khoản mẫu phục vụ kiểm thử hệ thống",
    ]
    for t_item in tables_list:
        add_p(doc, t_item, size=12.5, align=WD_ALIGN_PARAGRAPH.LEFT, space_before=1, space_after=3, line_spacing=1.2)

    # ==========================================================
    # SECTION 3: NỘI DUNG CHÍNH (Đánh số trang từ 1 ở chân trang)
    # ==========================================================
    sec3 = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_section(sec3, double_border=False)
    add_page_number_footer(sec3, start_at_one=True)

    # PHẦN MỘT: MỞ ĐẦU
    add_part_header(doc, "PHẦN MỘT: MỞ ĐẦU")

    add_heading_1(doc, "1. Đặt vấn đề")
    add_p(
        doc,
        "Trong quá trình học tập và nghiên cứu ngành Công nghệ thông tin, nhu cầu trao đổi kiến thức, hỏi đáp các lỗi kỹ thuật, chia sẻ tài liệu môn học và kinh nghiệm làm đồ án giữa sinh viên với sinh viên, cũng như giữa sinh viên với giảng viên là rất lớn. Tuy nhiên, các kênh trao đổi phổ biến hiện nay như nhóm chat mạng xã hội thường gặp hạn chế: bài viết dễ bị trôi, khó tìm kiếm lại theo chuyên mục hoặc thẻ công nghệ, không hỗ trợ định dạng mã nguồn (code block) rõ ràng và thiếu cơ chế xác thực độ tin cậy của câu trả lời.",
        first_line_indent=1.0,
    )
    add_p(
        doc,
        "Xuất phát từ nhu cầu thực tiễn đó, việc xây dựng một website chuyên biệt cho cộng đồng học tập CNTT kết hợp ưu điểm của blog chia sẻ kiến thức, diễn đàn hỏi đáp (Q&A), kho tài liệu học tập và công cụ quản trị thống kê thực tế là hết sức cần thiết.",
        first_line_indent=1.0,
    )

    add_heading_1(doc, "2. Ý nghĩa lý thuyết, thực tiễn của đề tài")
    add_bullet(doc, "Về mặt lý thuyết: ", "Vận dụng và hệ thống hóa kiến thức về kiến trúc ứng dụng Web hiện đại (Client–Server, RESTful API), phân quyền truy cập RBAC, bảo mật xác thực JWT, thiết kế CSDL quan hệ chuẩn hóa trên PostgreSQL và tối ưu truy vấn tìm kiếm bằng chỉ mục GIN (pg_trgm).")
    add_bullet(doc, "Về mặt thực tiễn: ", "Tạo môi trường học tập, trao đổi chuyên môn tập trung cho sinh viên và giảng viên ngành CNTT; hỗ trợ xem trước tài liệu trực tuyến (PDF, DOCX, TXT), duyệt bài chặt chẽ, thống kê trực quan dữ liệu thật, nhập/xuất báo cáo Excel và tích hợp Trợ lý AI tiết kiệm tài nguyên.")

    add_heading_1(doc, "3. Mục tiêu của đề tài")
    add_bullet(doc, "", "Xây dựng hoàn chỉnh Website chia sẻ kiến thức ngành CNTT (IT-Hub) theo mô hình kết hợp Blog cộng đồng và Q&A.")
    add_bullet(doc, "", "Xây dựng cơ chế phân quyền chặt chẽ cho 4 vai trò: Khách, Sinh viên, Giảng viên và Quản trị viên (Admin).")
    add_bullet(doc, "", "Hỗ trợ đăng/sửa bài viết Markdown kèm nhiều ảnh, hỏi đáp Q&A có chọn Best Answer, tính điểm uy tín, chia sẻ và xem trước tài liệu PDF/DOCX/TXT trực tiếp.")
    add_bullet(doc, "", "Xây dựng Dashboard quản trị tách biệt với biểu đồ thống kê dữ liệu thật từ PostgreSQL và Import/Export Excel (.xlsx).")
    add_bullet(doc, "", "Tích hợp Trợ lý AI CNTT ưu tiên kho 500 câu hỏi chuyên ngành và bộ nhớ đệm trên DB để tiết kiệm token, tự động từ chối câu hỏi ngoài phạm vi.")

    add_heading_1(doc, "4. Phạm vi của đề tài")
    add_p(
        doc,
        "Đề tài tập trung phát triển ứng dụng Web chạy trên trình duyệt máy tính và thiết bị di động (Responsive), phục vụ cho quy mô cộng đồng sinh viên và giảng viên trong khoa/trường. Hệ thống triển khai đầy đủ từ xác thực người dùng, đăng và duyệt nội dung, quản lý tài liệu, tìm kiếm, thống kê đến trợ lý hỏi đáp AI trên môi trường cục bộ (localhost) hoặc triển khai qua Docker.",
        first_line_indent=1.0,
    )

    add_heading_1(doc, "5. Các phương pháp nghiên cứu")
    add_bullet(doc, "Phương pháp khảo sát thực tế: ", "Tham khảo cấu trúc và trải nghiệm của các nền tảng cộng đồng CNTT lớn như Viblo, Medium và Stack Overflow.")
    add_bullet(doc, "Phương pháp phân tích thiết kế hệ thống: ", "Xây dựng sơ đồ Use Case, ERD, Logical Schema, Physical Relations, DFD và đặc tả API theo chuẩn OpenAPI/Swagger.")
    add_bullet(doc, "Phương pháp thực nghiệm và kiểm thử: ", "Cài đặt mã nguồn tách biệt Frontend – Backend, kiểm thử từng endpoint API, bẫy lỗi nhập liệu (validation, chống XSS/SQLi) và kiểm thử thực tế trên trình duyệt.")

    add_heading_1(doc, "6. Kế hoạch thực hiện đề tài")
    add_styled_table(
        doc,
        "Bảng 1: Kế hoạch thực hiện đề tài niên luận trong 5 giai đoạn",
        ["Giai đoạn", "Nội dung công việc chính", "Kết quả đầu ra"],
        [
            ["Phần 1", "Khảo sát nghiệp vụ, phân quyền RBAC, thiết kế CSDL PostgreSQL", "Tài liệu thiết kế, schema init.sql (13 bảng)"],
            ["Phần 2", "Xây dựng Backend RESTful API, JWT, Upload file, Swagger", "Mã nguồn Backend Node.js + TypeScript + Prisma"],
            ["Phần 3", "Xây dựng giao diện Frontend ReactJS, Markdown, xem ảnh/tài liệu", "Giao diện người dùng tông Xanh biển – Trắng"],
            ["Phần 4", "Dashboard Admin tách biệt, biểu đồ dữ liệu thật, Excel, Trợ lý AI", "Dashboard /admin, Import/Export Excel, AI 500 câu"],
            ["Phần 5", "Kiểm thử toàn diện, bẫy lỗi bảo mật và hoàn thiện báo cáo", "Hệ thống chạy ổn định và báo cáo Niên luận hoàn chỉnh"],
        ],
        col_widths_cm=[2.5, 8.0, 5.5],
        font_size=12,
    )

    doc.add_page_break()

    # PHẦN HAI: NỘI DUNG
    add_part_header(doc, "PHẦN HAI: NỘI DUNG")

    # CHƯƠNG 1
    add_chapter_title(doc, "CHƯƠNG 1: CƠ SỞ LÝ THUYẾT")

    add_heading_1(doc, "1. Các công trình liên quan")
    add_p(
        doc,
        "Hiện nay trên thế giới và tại Việt Nam có một số nền tảng chia sẻ kiến thức công nghệ tiêu biểu như Stack Overflow (mạnh về hỏi đáp kỹ thuật theo cơ chế vote và đánh dấu câu trả lời đúng), Viblo và Medium (mạnh về bài viết blog chuyên sâu định dạng Markdown, gắn thẻ công nghệ) [1], [2]. Tuy nhiên, các nền tảng công cộng này không gắn với bối cảnh đào tạo cụ thể của một Khoa/Trường đại học, chưa có cơ chế Giảng viên kiểm duyệt học thuật, chưa tích hợp kho tài liệu môn học kèm xem trước trực tiếp hay xuất báo cáo thống kê Excel cho công tác quản lý sinh viên.",
        first_line_indent=1.0,
    )

    add_heading_1(doc, "2. Một số lý thuyết ứng dụng trong việc xây dựng chương trình")
    add_heading_2(doc, "2.1. Kiến trúc RESTful API và ReactJS (SPA)")
    add_p(
        doc,
        "Hệ thống áp dụng kiến trúc tách biệt Frontend và Backend giao tiếp qua giao thức HTTP/JSON theo chuẩn RESTful API. Phía Frontend sử dụng ReactJS 18 kết hợp TypeScript và Tailwind CSS để xây dựng ứng dụng trang đơn (SPA), giúp chuyển trang mượt mà và kiểm soát chặt chẽ kiểu dữ liệu [3].",
        first_line_indent=1.0,
    )
    add_heading_2(doc, "2.2. Node.js, Express và Prisma ORM")
    add_p(
        doc,
        "Phía Backend sử dụng nền tảng Node.js với mô hình Non-blocking I/O bất đồng bộ, kết hợp Express.js và TypeScript. Tầng truy xuất dữ liệu sử dụng Prisma ORM giúp ánh xạ trực tiếp các bảng PostgreSQL sang đối tượng TypeScript an toàn kiểu và phòng chống lỗ hổng SQL Injection thông qua truy vấn tham số hóa [4].",
        first_line_indent=1.0,
    )
    add_heading_2(doc, "2.3. Hệ quản trị cơ sở dữ liệu PostgreSQL 16 và chỉ mục pg_trgm")
    add_p(
        doc,
        "PostgreSQL là hệ quản trị cơ sở dữ liệu quan hệ mã nguồn mở chuẩn doanh nghiệp, đảm bảo tính chất ACID trong giao dịch. Hệ thống kích hoạt extension pg_trgm (Trigram) kết hợp chỉ mục GIN để tăng tốc độ tìm kiếm gần đúng tiêu đề bài viết và tính độ tương đồng cho kho câu hỏi AI mà không cần quét toàn bộ bảng [5].",
        first_line_indent=1.0,
    )
    add_heading_2(doc, "2.4. Cơ chế xác thực JWT và phân quyền RBAC")
    add_p(
        doc,
        "Hệ thống sử dụng JSON Web Token (JWT) với cặp Access Token (thời hạn ngắn 15 phút) và Refresh Token (7 ngày) để xác thực phi trạng thái, kết hợp băm mật khẩu một chiều bằng thuật toán bcrypt. Mô hình phân quyền RBAC kiểm tra vai trò (STUDENT, LECTURER, ADMIN) tại tầng middleware trước khi cho phép thực thi các thao tác nhạy cảm.",
        first_line_indent=1.0,
    )
    add_heading_2(doc, "2.5. Tích hợp mô hình ngôn ngữ lớn (LLM) với Smart Cache")
    add_p(
        doc,
        "Để tối ưu chi phí tài nguyên khi tích hợp trí tuệ nhân tạo (Google Gemini API) [6], đề tài áp dụng kỹ thuật AI Response Caching kết hợp Token Budgeting: mọi câu hỏi đều được đối chiếu với kho tri thức lưu trên PostgreSQL trước; chỉ những câu hỏi CNTT mới mẻ chưa có trong kho mới gọi tới mô hình AI với giới hạn maxOutputTokens và tự động lưu lại kết quả cho những lần truy vấn sau.",
        first_line_indent=1.0,
    )

    doc.add_page_break()

    # CHƯƠNG 2
    add_chapter_title(doc, "CHƯƠNG 2: XÂY DỰNG CHƯƠNG TRÌNH")

    add_heading_1(doc, "1. Đặc tả hệ thống và phân quyền người dùng")
    add_p(
        doc,
        "Hệ thống IT-Hub phục vụ 4 nhóm tác nhân gồm: Khách (Guest), Sinh viên (STUDENT), Giảng viên (LECTURER) và Quản trị viên (ADMIN). Yêu cầu chức năng và phi chức năng được chi tiết hóa như sau:",
        first_line_indent=1.0,
    )
    add_bullet(doc, "Nhóm Khách (Guest): ", "Xem bài viết Blog, câu hỏi Q&A công khai, tìm kiếm, lọc theo chuyên mục/tag, xem trước (PDF/DOCX/TXT) và tải tài liệu công khai, tra cứu Trợ lý AI.")
    add_bullet(doc, "Nhóm Sinh viên (STUDENT): ", "Đăng ký/đăng nhập, cập nhật hồ sơ, đăng bài Blog (đính kèm nhiều ảnh), đặt câu hỏi Q&A (bài mới chờ Admin duyệt), chỉnh sửa/xóa bài chính chủ, bình luận đa cấp, Upvote/Downvote, Bookmark, báo cáo vi phạm, chọn Best Answer cho câu hỏi của mình và upload tài liệu chờ duyệt.")
    add_bullet(doc, "Nhóm Giảng viên (LECTURER): ", "Toàn bộ quyền Sinh viên + upload tài liệu được duyệt ngay, chọn Best Answer hỗ trợ sinh viên, truy cập Dashboard /admin để duyệt bài viết/tài liệu, xử lý báo cáo vi phạm, xem biểu đồ thống kê và Export báo cáo Excel.")
    add_bullet(doc, "Nhóm Quản trị viên (ADMIN): ", "Toàn quyền hệ thống: đăng bài xuất bản ngay, quản lý danh sách tài khoản (tìm kiếm, phân quyền STUDENT/LECTURER/ADMIN, khóa/mở khóa), Import hàng loạt tài khoản từ file Excel (.xlsx) và Export danh sách thành viên.")
    add_bullet(doc, "Yêu cầu phi chức năng: ", "Phản hồi truy vấn dữ liệu đệm dưới 1.5 giây; bảo mật mật khẩu bằng bcrypt, chống SQL Injection bằng Prisma, lọc bỏ thẻ HTML/XSS ở cả Client và Server; giao diện tương thích Responsive trên cả máy tính và điện thoại.")

    add_styled_table(
        doc,
        "Bảng 2: Ma trận phân quyền người dùng (RBAC) trong hệ thống IT-Hub",
        ["Chức năng", "Khách", "Sinh viên", "Giảng viên", "Admin"],
        [
            ["Xem bài viết công khai, hỏi đáp Q&A, tìm kiếm", "Có", "Có", "Có", "Có"],
            ["Xem trước (PDF/DOCX/TXT) và tải tài liệu công khai", "Có", "Có", "Có", "Có"],
            ["Đăng bài Blog / Q&A (đính kèm nhiều ảnh)", "Không", "Chờ duyệt", "Chờ duyệt", "Duyệt ngay"],
            ["Chỉnh sửa bài viết chính chủ, bình luận, Vote, Bookmark", "Không", "Có", "Có", "Có"],
            ["Chọn Best Answer cho câu hỏi Q&A", "Không", "Chủ câu hỏi", "Có", "Có"],
            ["Upload tài liệu học tập (.pdf, .docx, .pptx, .zip)", "Không", "Chờ duyệt", "Duyệt ngay", "Duyệt ngay"],
            ["Truy cập Dashboard /admin, duyệt bài/tài liệu, xử lý report", "Không", "Không", "Có", "Có"],
            ["Xem thống kê biểu đồ và Export báo cáo Excel", "Không", "Không", "Có", "Có"],
            ["Quản lý tài khoản (phân quyền, khóa/mở) & Import Excel", "Không", "Không", "Không", "Có"],
        ],
        col_widths_cm=[6.4, 2.0, 2.4, 2.6, 2.6],
        font_size=11.5,
    )

    add_figure(doc, "fig1_usecase.png", "Hình 1: Sơ đồ ca sử dụng hệ thống IT-Hub (Use Case Diagram)", width_cm=15.0)

    add_heading_1(doc, "2. Mô hình quan niệm dữ liệu (Conceptual ERD)")
    add_p(
        doc,
        "Sơ đồ quan niệm dữ liệu (ERD) biểu diễn các thực thể trung tâm của hệ thống IT-Hub gồm USERS, CATEGORIES, TAGS, POSTS, DOCUMENTS, COMMENTS, VOTES/BOOKMARKS, REPORTS/NOTIFICATIONS và AI_KNOWLEDGE_BASE cùng các bản số quan hệ (1–N, N–N) giữa chúng.",
        first_line_indent=1.0,
    )
    add_figure(doc, "fig2_erd.png", "Hình 2: Sơ đồ thực thể mối quan hệ (Conceptual ERD)", width_cm=15.5)

    add_heading_1(doc, "3. Mô hình luận lý (Logical Schema)")
    add_p(
        doc,
        "Sơ đồ thiết kế quan hệ luận lý (Logical Schema) chi tiết hóa các bảng quan hệ kèm các thuộc tính chính, khóa chính (PK) và khóa ngoại (FK) đảm bảo chuẩn hóa 3NF.",
        first_line_indent=1.0,
    )
    add_figure(doc, "fig3_logical.png", "Hình 3: Sơ đồ thiết kế quan hệ luận lý (Logical Schema)", width_cm=15.8)

    add_heading_1(doc, "4. Mô hình vật lý (Đặc tả chi tiết 13 bảng PostgreSQL)")
    add_p(
        doc,
        "Cơ sở dữ liệu it_knowledge_db được cài đặt trên PostgreSQL 16 gồm 13 bảng vật lý. Cấu trúc chi tiết từng bảng (tên trường, kiểu dữ liệu, khóa, ràng buộc và mô tả) được đặc tả từ Bảng 3.1 đến Bảng 3.13:",
        first_line_indent=1.0,
    )

    db_tables = [
        (
            "Bảng 3.1: Cấu trúc bảng users (Lưu thông tin tài khoản người dùng)",
            [
                ["id", "UUID", "PK", "NOT NULL", "Mã định danh duy nhất (uuid_generate_v4)"],
                ["full_name", "VARCHAR(120)", "", "NOT NULL", "Họ và tên đầy đủ của thành viên"],
                ["email", "VARCHAR(150)", "UQ", "NOT NULL", "Địa chỉ email đăng nhập (duy nhất)"],
                ["password_hash", "VARCHAR(255)", "", "NOT NULL", "Mật khẩu đã băm bằng thuật toán bcrypt"],
                ["role", "user_role", "", "DEFAULT 'STUDENT'", "Vai trò: STUDENT, LECTURER, ADMIN"],
                ["member_code", "VARCHAR(30)", "UQ", "NULL", "Mã số sinh viên hoặc mã giảng viên"],
                ["avatar_url / bio", "TEXT", "", "NULL", "Ảnh đại diện và giới thiệu bản thân"],
                ["reputation", "INTEGER", "", "DEFAULT 0", "Điểm uy tín tích lũy trong cộng đồng"],
                ["is_active", "BOOLEAN", "", "DEFAULT TRUE", "Trạng thái hoạt động (FALSE: bị khóa)"],
                ["created_at / updated_at", "TIMESTAMPTZ", "", "DEFAULT NOW()", "Thời điểm tạo và cập nhật tài khoản"],
            ],
        ),
        (
            "Bảng 3.2: Cấu trúc bảng categories (Lưu danh mục chuyên mục CNTT)",
            [
                ["id", "SERIAL", "PK", "NOT NULL", "Mã chuyên mục tự tăng"],
                ["name", "VARCHAR(100)", "UQ", "NOT NULL", "Tên chuyên mục (Web, CSDL, AI, ATTT...)"],
                ["slug", "VARCHAR(120)", "UQ", "NOT NULL", "Đường dẫn thân thiện URL"],
                ["description", "TEXT", "", "NULL", "Mô tả ngắn gọn chuyên mục"],
                ["created_at", "TIMESTAMPTZ", "", "DEFAULT NOW()", "Thời điểm tạo chuyên mục"],
            ],
        ),
        (
            "Bảng 3.3: Cấu trúc bảng tags (Lưu danh mục thẻ công nghệ)",
            [
                ["id", "SERIAL", "PK", "NOT NULL", "Mã thẻ công nghệ tự tăng"],
                ["name", "VARCHAR(60)", "UQ", "NOT NULL", "Tên thẻ (ReactJS, PostgreSQL, Docker...)"],
                ["slug", "VARCHAR(80)", "UQ", "NOT NULL", "Đường dẫn thân thiện URL của thẻ"],
                ["created_at", "TIMESTAMPTZ", "", "DEFAULT NOW()", "Thời điểm tạo thẻ"],
            ],
        ),
        (
            "Bảng 3.4: Cấu trúc bảng post_tags (Liên kết nhiều-nhiều bài viết và thẻ)",
            [
                ["post_id", "UUID", "PK, FK", "NOT NULL", "Tham chiếu posts(id) ON DELETE CASCADE"],
                ["tag_id", "INTEGER", "PK, FK", "NOT NULL", "Tham chiếu tags(id) ON DELETE CASCADE"],
            ],
        ),
        (
            "Bảng 3.5: Cấu trúc bảng posts (Lưu bài viết Blog và câu hỏi Q&A)",
            [
                ["id", "UUID", "PK", "NOT NULL", "Mã định danh duy nhất bài viết/câu hỏi"],
                ["title", "VARCHAR(255)", "", "NOT NULL", "Tiêu đề bài viết (có GIN index pg_trgm)"],
                ["slug", "VARCHAR(280)", "UQ", "NOT NULL", "Đường dẫn SEO duy nhất"],
                ["content", "TEXT", "", "NOT NULL", "Nội dung Markdown đã lọc HTML độc hại"],
                ["type", "post_type", "", "DEFAULT 'BLOG'", "Loại nội dung: BLOG hoặc QUESTION"],
                ["status", "content_status", "", "DEFAULT 'PUBLISHED'", "DRAFT, PENDING, PUBLISHED, REJECTED"],
                ["author_id", "UUID", "FK", "NOT NULL", "Tham chiếu users(id) (tác giả)"],
                ["category_id", "INTEGER", "FK", "NULL", "Tham chiếu categories(id)"],
                ["view_count", "INTEGER", "", "DEFAULT 0", "Tổng số lượt xem bài viết"],
                ["is_pinned", "BOOLEAN", "", "DEFAULT FALSE", "Cờ ghim bài viết quan trọng lên đầu"],
                ["images", "TEXT[]", "", "DEFAULT '{}'", "Mảng đường dẫn ảnh đính kèm (tối đa 10)"],
                ["accepted_comment_id", "UUID", "FK", "NULL", "Tham chiếu comments(id) (Best Answer)"],
                ["reject_reason", "TEXT", "", "NULL", "Lý do từ chối duyệt bài (nếu có)"],
            ],
        ),
        (
            "Bảng 3.6: Cấu trúc bảng comments (Lưu bình luận và trả lời lồng nhau)",
            [
                ["id", "UUID", "PK", "NOT NULL", "Mã định danh bình luận"],
                ["content", "TEXT", "", "NOT NULL", "Nội dung bình luận/câu trả lời"],
                ["post_id", "UUID", "FK", "NOT NULL", "Tham chiếu posts(id) ON DELETE CASCADE"],
                ["user_id", "UUID", "FK", "NOT NULL", "Tham chiếu users(id) ON DELETE CASCADE"],
                ["parent_id", "UUID", "FK", "NULL", "Tham chiếu comments(id) (bình luận cha)"],
                ["created_at / updated_at", "TIMESTAMPTZ", "", "DEFAULT NOW()", "Thời điểm tạo và chỉnh sửa"],
            ],
        ),
        (
            "Bảng 3.7: Cấu trúc bảng documents (Lưu tài liệu học tập)",
            [
                ["id", "UUID", "PK", "NOT NULL", "Mã định danh tài liệu"],
                ["title", "VARCHAR(255)", "", "NOT NULL", "Tên hiển thị tài liệu"],
                ["description", "TEXT", "", "NULL", "Mô tả nội dung tài liệu"],
                ["file_url", "TEXT", "", "NOT NULL", "Đường dẫn lưu trữ tệp trên server"],
                ["file_name", "VARCHAR(255)", "", "NOT NULL", "Tên file gốc tiếng Việt (UTF-8)"],
                ["file_type", "VARCHAR(50)", "", "NOT NULL", "Phần mở rộng: pdf, docx, pptx, zip, txt..."],
                ["file_size_bytes", "BIGINT", "", "NOT NULL", "Dung lượng tệp tính bằng byte"],
                ["download_count", "INTEGER", "", "DEFAULT 0", "Số lượt tải xuống tài liệu"],
                ["status", "content_status", "", "DEFAULT 'PENDING'", "Trạng thái kiểm duyệt tài liệu"],
                ["uploader_id", "UUID", "FK", "NOT NULL", "Tham chiếu users(id)"],
                ["category_id", "INTEGER", "FK", "NULL", "Tham chiếu categories(id)"],
            ],
        ),
        (
            "Bảng 3.8: Cấu trúc bảng votes (Lưu lượt Upvote/Downvote)",
            [
                ["user_id", "UUID", "PK, FK", "NOT NULL", "Tham chiếu users(id) (người bình chọn)"],
                ["target_id", "UUID", "PK", "NOT NULL", "Mã bài viết hoặc bình luận được vote"],
                ["target_type", "vote_target_type", "PK", "NOT NULL", "Loại đối tượng: POST hoặc COMMENT"],
                ["value", "SMALLINT", "", "CHECK (-1, 1)", "Giá trị vote: +1 (Upvote) hoặc -1 (Downvote)"],
            ],
        ),
        (
            "Bảng 3.9: Cấu trúc bảng bookmarks (Lưu bài viết yêu thích)",
            [
                ["user_id", "UUID", "PK, FK", "NOT NULL", "Tham chiếu users(id)"],
                ["post_id", "UUID", "PK, FK", "NOT NULL", "Tham chiếu posts(id)"],
                ["created_at", "TIMESTAMPTZ", "", "DEFAULT NOW()", "Thời điểm lưu bài viết"],
            ],
        ),
        (
            "Bảng 3.10: Cấu trúc bảng reports (Lưu báo cáo vi phạm)",
            [
                ["id", "UUID", "PK", "NOT NULL", "Mã định danh báo cáo"],
                ["reporter_id", "UUID", "FK", "NOT NULL", "Tham chiếu users(id) (người báo cáo)"],
                ["target_id", "UUID", "NOT NULL", "ID đối tượng bị báo cáo"],
                ["target_type", "report_target_type", "", "NOT NULL", "POST, COMMENT hoặc DOCUMENT"],
                ["reason", "TEXT", "", "NOT NULL", "Lý do báo cáo vi phạm"],
                ["status", "report_status", "", "DEFAULT 'PENDING'", "PENDING, RESOLVED, DISMISSED"],
                ["resolved_by", "UUID", "FK", "NULL", "Tham chiếu users(id) (người xử lý)"],
            ],
        ),
        (
            "Bảng 3.11: Cấu trúc bảng notifications (Lưu thông báo tương tác)",
            [
                ["id", "UUID", "PK", "NOT NULL", "Mã định danh thông báo"],
                ["user_id", "UUID", "FK", "NOT NULL", "Tham chiếu users(id) (người nhận)"],
                ["message", "TEXT", "", "NOT NULL", "Nội dung thông báo"],
                ["link", "VARCHAR(255)", "", "NULL", "Đường dẫn tới bài viết liên quan"],
                ["is_read", "BOOLEAN", "", "DEFAULT FALSE", "Trạng thái đã đọc/chưa đọc"],
            ],
        ),
        (
            "Bảng 3.12: Cấu trúc bảng ai_knowledge_base (Kho 500+ câu hỏi & Cache AI)",
            [
                ["id", "UUID", "PK", "NOT NULL", "Mã định danh mục tri thức"],
                ["category", "VARCHAR(100)", "", "NOT NULL", "Chuyên ngành (Web, CSDL, AI, ATTT, CNPM)"],
                ["question", "TEXT", "", "NOT NULL", "Câu hỏi (có GIN index pg_trgm)"],
                ["answer", "TEXT", "", "NOT NULL", "Câu trả lời chuẩn hoặc AI học được"],
                ["source", "VARCHAR(30)", "", "DEFAULT 'SEED'", "Nguồn: SEED (500 câu) hoặc AI_LEARNED"],
                ["tokens_used", "INTEGER", "", "DEFAULT 0", "Số token tiêu thụ khi sinh câu trả lời mới"],
                ["hit_count", "INTEGER", "", "DEFAULT 0", "Số lần tái sử dụng câu trả lời (0 token)"],
            ],
        ),
        (
            "Bảng 3.13: Cấu trúc bảng ai_post_cache (Cache tóm tắt bài viết AI)",
            [
                ["post_id", "UUID", "PK, FK", "NOT NULL", "Tham chiếu posts(id) ON DELETE CASCADE"],
                ["task_type", "VARCHAR(20)", "PK", "NOT NULL", "Loại tác vụ AI: SUMMARY hoặc QUIZ"],
                ["response_text", "TEXT", "", "NOT NULL", "Nội dung tóm tắt lưu đệm"],
                ["tokens_used", "INTEGER", "", "DEFAULT 0", "Số token đã dùng lần đầu"],
                ["hit_count", "INTEGER", "", "DEFAULT 0", "Số lần người dùng đọc lại từ cache"],
            ],
        ),
    ]

    for cap, rows in db_tables:
        # Sửa lại dòng thiếu phần tử ở Bảng 3.10 nếu có
        fixed_rows = [r if len(r) == 5 else [r[0], r[1], "", r[2], r[3]] for r in rows]
        add_styled_table(
            doc,
            cap,
            ["Tên trường", "Kiểu dữ liệu", "Khóa", "Ràng buộc", "Mô tả"],
            fixed_rows,
            col_widths_cm=[3.2, 2.7, 1.5, 2.8, 5.8],
            font_size=10.5,
        )

    add_heading_1(doc, "5. Mô hình liên kết dữ liệu (Physical Relations)")
    add_p(
        doc,
        "Sơ đồ liên kết khóa ngoại vật lý thể hiện trực quan hướng tham chiếu khóa ngoại giữa các bảng dữ liệu chính trong PostgreSQL, bảo đảm tính toàn vẹn tham chiếu (ON DELETE CASCADE / SET NULL).",
        first_line_indent=1.0,
    )
    add_figure(doc, "fig_physical.png", "Hình 4: Sơ đồ liên kết khóa ngoại vật lý (Physical Database Relations)", width_cm=15.8)

    add_heading_1(doc, "6. Mô hình xử lý thông tin (DFD & Luồng Trợ lý AI)")
    add_p(
        doc,
        "Mô hình xử lý thông tin của hệ thống được biểu diễn qua Sơ đồ luồng dữ liệu ngữ cảnh (Context DFD - Hình 5), Sơ đồ luồng dữ liệu mức 0 (DFD Level 0 - Hình 6) và Sơ đồ luồng xử lý Trợ lý AI 3 tầng kết hợp Smart Cache (Hình 7).",
        first_line_indent=1.0,
    )
    add_figure(doc, "fig4_dfd.png", "Hình 5: Sơ đồ luồng dữ liệu ngữ cảnh (Context DFD - Level 0)", width_cm=15.5)
    add_figure(doc, "fig_dfd0.png", "Hình 6: Sơ đồ luồng dữ liệu mức 0 (DFD Level 0)", width_cm=15.5)
    add_figure(doc, "fig5_ai_flow.png", "Hình 7: Sơ đồ luồng xử lý Trợ lý AI 3 tầng & Smart Cache", width_cm=15.5)

    add_heading_1(doc, "7. Các giải thuật, mô-đun xử lý tiêu biểu & Công cụ sử dụng")
    add_bullet(doc, "Mô-đun Tính điểm uy tín (Reputation): ", "Cộng +5 điểm khi bài viết được Admin duyệt, +2 điểm khi nhận Upvote, +15 điểm khi được chọn Best Answer, trừ 1 điểm khi nhận Downvote (không tự cộng khi tự vote bài của mình).")
    add_bullet(doc, "Mô-đun Xem trước & Tải tài liệu chuẩn UTF-8: ", "Tự động giải mã lỗi font Mojibake tiếng Việt khi upload/tải file; chuyển đổi file Word (.docx) sang HTML sạch bằng thư viện mammoth và xuất luồng PDF dạng Blob để xem trước trực tiếp không bị chặn bởi chính sách trình duyệt.")
    add_bullet(doc, "Mô-đun Bẫy lỗi đầu vào & Chống XSS: ", "Kiểm tra Regex Unicode (/^[\\p{L}\\s.]+$/u) cho họ tên (chặn số, cho phép dấu chấm học vị TS./ThS.); loại bỏ thẻ HTML độc hại (<script>, <div>, <iframe>...) bằng stripHtmlTags và sanitizeMarkdownContent.")
    add_bullet(doc, "Mô-đun Import/Export Excel (.xlsx): ", "Sử dụng ExcelJS cho phép tải file mẫu, import hàng loạt tài khoản có kiểm tra lỗi từng dòng và xuất báo cáo thống kê 2 sheet theo khoảng thời gian.")

    add_styled_table(
        doc,
        "Bảng 4: Tổng hợp công cụ và thư viện sử dụng trong dự án",
        ["Thành phần", "Công nghệ / Thư viện", "Mục đích sử dụng"],
        [
            ["Frontend", "ReactJS 18, TypeScript, Vite, Tailwind CSS", "Giao diện SPA tông màu Xanh biển – Trắng, Responsive."],
            ["Trực quan hóa", "Recharts, Lucide React, React Markdown", "Vẽ biểu đồ thống kê dữ liệu thật và hiển thị bài viết Markdown."],
            ["Backend", "Node.js, Express, TypeScript, Zod", "Xây dựng RESTful API, kiểm tra tính hợp lệ dữ liệu đầu vào."],
            ["CSDL & ORM", "PostgreSQL 16, Prisma ORM", "Lưu trữ 13 bảng quan hệ, tìm kiếm pg_trgm, chống SQLi."],
            ["Bảo mật & File", "JWT, Bcryptjs, Helmet, Multer, Mammoth, ExcelJS", "Xác thực, upload ảnh/file, xem trước DOCX và xử lý Excel."],
            ["Tài liệu API & AI", "Swagger (OpenAPI), Google Gemini API", "Kiểm thử API trực quan và hỗ trợ giải đáp kiến thức CNTT mới."],
        ],
        col_widths_cm=[3.2, 5.8, 7.0],
        font_size=11.5,
    )

    add_heading_1(doc, "8. Giới thiệu các giao diện chính của chương trình")

    add_heading_2(doc, "8.1. Giao diện Trang chủ & Tin tức cộng đồng (/)")
    add_p(
        doc,
        "Chức năng hiển thị toàn bộ bài viết Blog và câu hỏi Q&A đã được Admin phê duyệt. Người dùng có thể tìm kiếm nhanh trên thanh điều hướng, lọc theo 5 chuyên mục CNTT, thẻ công nghệ (Tags), phân loại Blog/Q&A/Chưa có Best Answer, sắp xếp Mới nhất/Phổ biến và xem lưới ảnh nhiều hình kiểu mạng xã hội.",
        first_line_indent=1.0,
    )
    add_figure(doc, "ui_home.png", "Hình 8: Giao diện Trang chủ & Tin tức cộng đồng (IT-Hub)", width_cm=15.5)

    add_heading_2(doc, "8.2. Giao diện Chi tiết bài viết & Bình chọn (/posts/:slug)")
    add_p(
        doc,
        "Hiển thị đầy đủ nội dung Markdown kèm định dạng code block rõ ràng, Lightbox xem toàn bộ ảnh đính kèm, thanh bình chọn Upvote/Downvote, nút Lưu bài viết (Bookmark), Báo cáo vi phạm, nút Tóm tắt AI có bộ nhớ đệm, nút Chỉnh sửa bài viết chính chủ và khu vực bình luận đa cấp có chọn Best Answer.",
        first_line_indent=1.0,
    )
    add_figure(doc, "ui_post_detail.png", "Hình 9: Giao diện Chi tiết bài viết & Bình chọn Upvote/Downvote", width_cm=15.5)

    add_heading_2(doc, "8.3. Giao diện Kho tài liệu học tập CNTT (/documents)")
    add_p(
        doc,
        "Cho phép thành viên chia sẻ tài liệu học tập (.pdf, .docx, .pptx, .zip, .txt, .md), tìm kiếm/lọc theo chuyên mục, tải xuống đúng tên file tiếng Việt gốc (tự động đếm lượt tải) và bấm Xem trước để đọc trực tiếp nội dung file PDF, DOCX, TXT/MD ngay trên trình duyệt mà không cần tải về.",
        first_line_indent=1.0,
    )
    add_figure(doc, "ui_documents.png", "Hình 10: Giao diện Kho tài liệu học tập CNTT (Hỗ trợ xem trước PDF/DOCX)", width_cm=15.5)

    add_heading_2(doc, "8.4. Giao diện Trợ lý Hỏi đáp Kiến thức CNTT (/ai-assistant)")
    add_p(
        doc,
        "Cung cấp khung hỏi đáp trực tiếp ưu tiên tìm trong Kho tri thức 500+ câu hỏi trên PostgreSQL trước (0 token, phản hồi tức thì). Các câu hỏi CNTT mới sẽ được chuyển tới Gemini API (tự động chuyển model dự phòng khi quá tải) rồi lưu vào kho; các câu hỏi ngoài phạm vi CNTT sẽ bị từ chối lịch sự đúng 1 dòng.",
        first_line_indent=1.0,
    )
    add_figure(doc, "ui_ai.png", "Hình 11: Giao diện Trợ lý hỏi đáp kiến thức CNTT (Kho 500 câu & AI)", width_cm=15.5)

    add_heading_2(doc, "8.5. Giao diện Đăng nhập & Đăng ký tài khoản (/login, /register)")
    add_p(
        doc,
        "Giao diện xác thực sử dụng tông màu Xanh biển – Trắng đồng bộ với logo Trường Đại học Đồng Tháp. Biểu mẫu đăng ký kiểm tra chặt chẽ định dạng email (phải có @), họ tên không được chứa số/ký tự đặc biệt, mã sinh viên hợp lệ và mật khẩu tối thiểu 6 ký tự.",
        first_line_indent=1.0,
    )
    add_figure(doc, "ui_login.png", "Hình 12: Giao diện Đăng nhập hệ thống IT-Hub", width_cm=15.0)
    add_figure(doc, "ui_register.png", "Hình 13: Giao diện Đăng ký tài khoản Sinh viên mới", width_cm=15.0)

    add_heading_2(doc, "8.6. Các phân hệ Soạn thảo (/write), Hồ sơ (/profile) và Dashboard Quản trị (/admin)")
    add_bullet(doc, "Trang soạn thảo & chỉnh sửa bài viết (/write, /posts/:slug/edit): ", "Hỗ trợ chọn loại Blog/Q&A, xem trước Markdown trực tiếp, tải tối đa 10 ảnh minh họa và xóa/thêm ảnh khi chỉnh sửa bài viết cũ.")
    add_bullet(doc, "Trang Hồ sơ cá nhân (/profile): ", "Hiển thị điểm uy tín, bảng quy tắc cộng/trừ điểm, tab Bài viết của tôi (kèm trạng thái Chờ duyệt/Đã duyệt/Từ chối) và tab Bài viết đã lưu.")
    add_bullet(doc, "Dashboard Quản trị tách biệt (/admin): ", "Thiết kế bố cục độc lập với thanh bên cố định gồm: Tổng quan hệ thống, Thống kê & Biểu đồ dữ liệu thật (AreaChart theo tháng, BarChart theo chuyên mục, Top Tags, Top Thành viên đóng góp), Import/Export Excel (.xlsx), Quản lý & duyệt bài viết/tài liệu, Quản lý tài khoản (phân quyền, khóa/mở khóa) và Xử lý báo cáo vi phạm.")

    doc.add_page_break()

    # PHẦN BA: KẾT LUẬN
    add_part_header(doc, "PHẦN BA: KẾT LUẬN")
    add_heading_1(doc, "1. Kết quả đạt được")
    add_p(
        doc,
        "Sau quá trình phân tích, thiết kế và lập trình, đề tài đã hoàn thành toàn bộ các mục tiêu đề ra ban đầu: xây dựng thành công Website chia sẻ kiến thức ngành CNTT (IT-Hub) với đầy đủ các phân hệ Blog, Hỏi đáp Q&A, Kho tài liệu có xem trước PDF/DOCX/TXT, phân quyền chặt chẽ 4 vai trò, Dashboard Admin tách biệt có thống kê dữ liệu thật và Import/Export Excel.",
        first_line_indent=1.0,
    )
    add_p(
        doc,
        "Điểm nổi bật về tính mới của đề tài là việc tích hợp thành công Trợ lý AI CNTT kết hợp bộ dữ liệu 500 câu hỏi chuyên ngành trên PostgreSQL (pg_trgm), giúp trả lời tức thì với 0 token cho các kiến thức nền tảng, tự học câu trả lời mới và từ chối lịch sự các câu hỏi ngoài phạm vi chuyên ngành.",
        first_line_indent=1.0,
    )
    add_heading_1(doc, "2. Hạn chế")
    add_bullet(doc, "", "Chức năng thông báo hiện tại cập nhật khi chuyển trang hoặc tải lại, chưa tích hợp WebSocket (Socket.IO) để đẩy thông báo tức thì theo thời gian thực.")
    add_bullet(doc, "", "Các tệp ảnh và tài liệu hiện đang lưu trữ trên ổ đĩa máy chủ cục bộ; khi mở rộng quy mô lớn cần chuyển sang dịch vụ lưu trữ đám mây (AWS S3 hoặc Cloudinary).")
    add_heading_1(doc, "3. Hướng phát triển")
    add_bullet(doc, "", "Tích hợp Socket.IO cho thông báo thời gian thực và thảo luận trực tiếp trong các chủ đề Q&A.")
    add_bullet(doc, "", "Xây dựng chức năng Lộ trình học tập theo môn học (Series) và hệ thống Huy hiệu thành tích tự động cho sinh viên.")
    add_bullet(doc, "", "Nâng cấp tìm kiếm ngữ nghĩa bằng vector embedding (pgvector) trên PostgreSQL và triển khai chính thức hệ thống lên môi trường Cloud (Vercel, Render, Neon).")

    doc.add_page_break()

    # GHI CHÚ CÁC THUẬT NGỮ
    add_part_header(doc, "GHI CHÚ CÁC THUẬT NGỮ")
    glossary = [
        ("API (Application Programming Interface): ", "Giao diện lập trình ứng dụng cho phép các phần mềm giao tiếp trao đổi dữ liệu với nhau."),
        ("RESTful API: ", "Kiến trúc thiết kế API sử dụng các phương thức chuẩn HTTP (GET, POST, PATCH, DELETE) và dữ liệu JSON."),
        ("JWT (JSON Web Token): ", "Chuẩn mã hóa chuỗi token gọn nhẹ dùng để xác thực người dùng phi trạng thái."),
        ("RBAC (Role-Based Access Control): ", "Mô hình kiểm soát và phân quyền truy cập dựa trên vai trò của người dùng."),
        ("ORM (Object-Relational Mapping): ", "Kỹ thuật ánh xạ các bảng trong cơ sở dữ liệu quan hệ sang đối tượng trong ngôn ngữ lập trình."),
        ("ERD (Entity Relationship Diagram): ", "Sơ đồ biểu diễn quan hệ giữa các thực thể dữ liệu."),
        ("DFD (Data Flow Diagram): ", "Sơ đồ biểu diễn dòng chảy dữ liệu trong hệ thống thông tin."),
        ("XSS (Cross-Site Scripting): ", "Lỗ hổng bảo mật cho phép chèn mã kịch bản độc hại vào trang web."),
        ("pg_trgm: ", "Extension của PostgreSQL hỗ trợ tách chuỗi 3 ký tự (trigram) để tìm kiếm gần đúng tốc độ cao."),
        ("LLM (Large Language Model): ", "Mô hình ngôn ngữ lớn trí tuệ nhân tạo có khả năng hiểu và sinh ngôn ngữ tự nhiên."),
    ]
    for term, desc in glossary:
        add_bullet(doc, term, desc)

    doc.add_page_break()

    # TÀI LIỆU THAM KHẢO
    add_part_header(doc, "TÀI LIỆU THAM KHẢO")
    add_heading_1(doc, "1. Tài liệu tiếng Việt & Tiếng Anh")
    refs = [
        "[1] Stack Overflow, “Stack Overflow Architecture & Q&A Reputation System”, truy cập 2026.",
        "[2] Viblo Asia, “Nền tảng chia sẻ kiến thức lập trình bằng Markdown”, truy cập 2026.",
        "[3] Meta Open Source, “React Documentation – Learn React & Hooks”, https://react.dev, truy cập 2026.",
        "[4] Prisma Labs, “Prisma ORM Documentation for TypeScript & PostgreSQL”, https://www.prisma.io/docs, truy cập 2026.",
        "[5] PostgreSQL Global Development Group, “PostgreSQL 16 Documentation – pg_trgm & GIN Indexes”, https://www.postgresql.org/docs/16, truy cập 2026.",
        "[6] Google AI for Developers, “Gemini API Documentation”, https://ai.google.dev, truy cập 2026.",
    ]
    for ref in refs:
        add_p(doc, ref, size=13, align=WD_ALIGN_PARAGRAPH.LEFT, space_before=0, space_after=6, line_spacing=1.3)

    # ==========================================================
    # SECTION 4: PHỤ LỤC (Không đánh số trang)
    # ==========================================================
    sec4 = doc.add_section(WD_SECTION.NEW_PAGE)
    configure_section(sec4, double_border=False)
    clear_footer(sec4)

    add_part_header(doc, "PHỤ LỤC")
    add_heading_1(doc, "1. Hướng dẫn cài đặt và chạy chương trình Demo")
    add_bullet(doc, "Bước 1 – Khởi động PostgreSQL 16: ", "Chạy script start-db.ps1 tại thư mục gốc dự án (hoặc docker compose up -d).")
    add_bullet(doc, "Bước 2 – Nạp dữ liệu mẫu & khởi động Backend: ", "Tại thư mục backend/, cấu hình file .env (DATABASE_URL, GEMINI_API_KEY), chạy lệnh npm install, npx prisma generate, npm run prisma:seed, npm run prisma:seed-ai (nạp 500 câu hỏi AI) và npm run dev (cổng 5000).")
    add_bullet(doc, "Bước 3 – Khởi động Frontend: ", "Tại thư mục frontend/, chạy lệnh npm install và npm run dev, sau đó truy cập địa chỉ http://localhost:5173 trên trình duyệt.")

    add_styled_table(
        doc,
        "Bảng 5: Danh sách tài khoản mẫu phục vụ kiểm thử hệ thống",
        ["Vai trò", "Email đăng nhập", "Mật khẩu", "Ghi chú kiểm thử"],
        [
            ["Quản trị viên (Admin)", "admin@itforum.edu.vn", "123456", "Truy cập Dashboard /admin, duyệt bài, phân quyền, Excel"],
            ["Giảng viên", "giangvien@itforum.edu.vn", "123456", "Đăng tài liệu duyệt ngay, duyệt nội dung, chọn Best Answer"],
            ["Sinh viên", "sinhvien@itforum.edu.vn", "123456", "Đăng bài chờ Admin duyệt, hỏi đáp Q&A, tải tài liệu, vote"],
        ],
        col_widths_cm=[3.8, 5.2, 2.2, 4.8],
        font_size=11.5,
    )

    add_heading_1(doc, "2. Giới thiệu một số tính năng tiêu biểu khác của đề tài")
    add_bullet(doc, "Kiểm thử API qua Swagger UI: ", "Hệ thống tích hợp sẵn tài liệu API tương tác tại địa chỉ http://localhost:5000/api-docs cho phép kiểm thử toàn bộ endpoint có gắn JWT Bearer Token.")
    add_bullet(doc, "Tối ưu hóa tìm kiếm và lưu trữ: ", "Kết hợp chỉ mục GIN (pg_trgm) cho tiêu đề bài viết và kho câu hỏi AI giúp tốc độ phản hồi dưới 10 mili-giây khi tái sử dụng câu trả lời từ bộ nhớ đệm.")

    doc.save(OUTPUT_PATH)
    print(f"Generated enriched report successfully: {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
