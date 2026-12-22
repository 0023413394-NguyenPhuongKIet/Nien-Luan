import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

LOGO_PATH = r"d:\NienLuan\frontend\public\logo-dthu.jpg"
IMG_DIR = r"d:\NienLuan\docs\images"
OUTPUT_PPTX = r"d:\NienLuan\Thuyet_Trinh_Nien_Luan_IT_Hub_NguyenPhuongKiet.pptx"

# Bảng màu chủ đạo: Xanh biển & Trắng
OCEAN_DARK = RGBColor(7, 89, 133)      # #075985
OCEAN_MAIN = RGBColor(2, 132, 199)     # #0284c7
OCEAN_MED = RGBColor(14, 165, 233)     # #0ea5e9
OCEAN_LIGHT = RGBColor(224, 242, 254)  # #e0f2fe
OCEAN_BG = RGBColor(240, 249, 255)     # #f0f9ff
WHITE = RGBColor(255, 255, 255)
TEXT_DARK = RGBColor(15, 23, 42)       # #0f172a
TEXT_MUTED = RGBColor(71, 85, 105)     # #475569
BORDER_SOFT = RGBColor(186, 230, 253)  # #bae6fd

FONT_MAIN = "Times New Roman"
TOTAL_SLIDES = 14


def set_bg(slide, color=WHITE):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, left, top, width, height, fill_color, border_color=None, rounded=False):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(shape_type, Inches(left), Inches(top), Inches(width), Inches(height))
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill_color
    if border_color:
        shp.line.color.rgb = border_color
        shp.line.width = Pt(1.2)
    else:
        shp.line.fill.background()
    if rounded:
        try:
            shp.adjustments[0] = 0.06
        except Exception:
            pass
    return shp


def add_textbox(
    slide, left, top, width, height, text="",
    size=16, bold=False, italic=False, color=TEXT_DARK,
    align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.TOP, line_spacing=1.25
):
    tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = Inches(0.06)
    tf.margin_right = Inches(0.06)
    tf.margin_top = Inches(0.04)
    tf.margin_bottom = Inches(0.04)
    if text:
        p = tf.paragraphs[0]
        p.alignment = align
        p.line_spacing = line_spacing
        r = p.add_run()
        r.text = text
        r.font.name = FONT_MAIN
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.italic = italic
        r.font.color.rgb = color
    return tb


def add_bullets(slide, left, top, width, height, items, size=14.5, color=TEXT_DARK, space_after=6):
    tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.05)
    tf.margin_right = Inches(0.05)
    for idx, item in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = PP_ALIGN.LEFT
        p.space_after = Pt(space_after)
        p.line_spacing = 1.2
        if isinstance(item, tuple):
            lead, body = item
            r1 = p.add_run()
            r1.text = "• " + lead
            r1.font.name = FONT_MAIN
            r1.font.size = Pt(size)
            r1.font.bold = True
            r1.font.color.rgb = OCEAN_DARK
            r2 = p.add_run()
            r2.text = body
            r2.font.name = FONT_MAIN
            r2.font.size = Pt(size)
            r2.font.color.rgb = color
        else:
            r = p.add_run()
            r.text = "• " + item
            r.font.name = FONT_MAIN
            r.font.size = Pt(size)
            r.font.color.rgb = color
    return tb


def add_chrome(slide, title, subtitle, page_num):
    set_bg(slide, WHITE)
    # Header bar xanh biển
    add_rect(slide, 0, 0, 13.333, 1.05, OCEAN_DARK)
    add_rect(slide, 0, 1.05, 13.333, 0.06, OCEAN_MED)

    # Logo nhỏ trong khung trắng tròn/bo góc ở góc trái header
    if os.path.exists(LOGO_PATH):
        add_rect(slide, 0.35, 0.12, 0.80, 0.80, WHITE, rounded=True)
        slide.shapes.add_picture(LOGO_PATH, Inches(0.39), Inches(0.16), width=Inches(0.72), height=Inches(0.72))

    add_textbox(slide, 1.32, 0.12, 11.4, 0.52, title, size=24, bold=True, color=WHITE)
    add_textbox(slide, 1.32, 0.62, 11.4, 0.35, subtitle, size=13, italic=True, color=OCEAN_LIGHT)

    # Footer bar mảnh & số trang
    add_rect(slide, 0, 7.08, 13.333, 0.42, OCEAN_BG)
    add_rect(slide, 0, 7.07, 13.333, 0.02, BORDER_SOFT)
    add_textbox(
        slide, 0.45, 7.12, 9.5, 0.32,
        "IT-Hub | Website Chia sẻ Kiến thức Ngành CNTT — Niên luận CNPM (NLCNPM23CS-48)",
        size=11, italic=True, color=TEXT_MUTED,
    )
    add_textbox(
        slide, 11.0, 7.12, 1.95, 0.32,
        f"Trang {page_num} / {TOTAL_SLIDES}",
        size=11.5, bold=True, color=OCEAN_DARK, align=PP_ALIGN.RIGHT,
    )


def add_img_card(slide, left, top, width, height, img_name, caption):
    add_rect(slide, left, top, width, height, WHITE, border_color=BORDER_SOFT, rounded=True)
    img_path = os.path.join(IMG_DIR, img_name)
    if os.path.exists(img_path):
        from PIL import Image
        with Image.open(img_path) as im:
            iw, ih = im.size
        box_w = width - 0.18
        box_h = height - 0.50
        ratio = min(box_w / iw, box_h / ih)
        dw = iw * ratio
        dh = ih * ratio
        ix = left + (width - dw) / 2
        iy = top + 0.08 + (box_h - dh) / 2
        slide.shapes.add_picture(img_path, Inches(ix), Inches(iy), width=Inches(dw), height=Inches(dh))
    add_textbox(
        slide, left + 0.08, top + height - 0.38, width - 0.16, 0.32,
        caption, size=11.5, italic=True, bold=True, color=OCEAN_DARK, align=PP_ALIGN.CENTER,
    )


def main():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # ==========================================================
    # SLIDE 1: TRANG GIỚI THIỆU ĐỀ TÀI (BÌA)
    # ==========================================================
    s1 = prs.slides.add_slide(blank_layout)
    set_bg(s1, WHITE)
    # Cột trang trí xanh biển bên trái
    add_rect(s1, 0, 0, 4.1, 7.5, OCEAN_DARK)
    add_rect(s1, 4.1, 0, 0.10, 7.5, OCEAN_MED)

    # Logo trường nổi bật trong nền trắng bên trái
    if os.path.exists(LOGO_PATH):
        add_rect(s1, 1.05, 0.85, 2.0, 2.0, WHITE, rounded=True)
        s1.shapes.add_picture(LOGO_PATH, Inches(1.17), Inches(0.97), width=Inches(1.76), height=Inches(1.76))

    add_textbox(
        s1, 0.3, 3.15, 3.5, 0.9,
        "TRƯỜNG ĐẠI HỌC ĐỒNG THÁP\nKHOA CÔNG NGHỆ VÀ KỸ THUẬT",
        size=15, bold=True, color=WHITE, align=PP_ALIGN.CENTER,
    )
    add_rect(s1, 0.8, 4.15, 2.5, 0.03, OCEAN_LIGHT)
    add_textbox(
        s1, 0.3, 4.45, 3.5, 2.0,
        "NIÊN LUẬN CNPM\nMã số đề tài:\nNLCNPM23CS-48\n\nĐồng Tháp, 21/12/2026",
        size=13.5, color=OCEAN_LIGHT, align=PP_ALIGN.CENTER,
    )

    # Phần nội dung chính bên phải
    add_rect(s1, 4.65, 0.95, 3.4, 0.42, OCEAN_LIGHT, rounded=True)
    add_textbox(s1, 4.75, 1.00, 3.2, 0.32, "BÁO CÁO THUYẾT TRÌNH ĐỀ TÀI", size=12.5, bold=True, color=OCEAN_DARK, align=PP_ALIGN.CENTER)

    add_textbox(
        s1, 4.65, 1.75, 8.2, 1.9,
        "XÂY DỰNG WEBSITE\nCHIA SẺ KIẾN THỨC NGÀNH\nCÔNG NGHỆ THÔNG TIN (IT-HUB)",
        size=30, bold=True, color=OCEAN_DARK, line_spacing=1.2,
    )
    add_rect(s1, 4.65, 3.85, 2.2, 0.07, OCEAN_MAIN)

    add_rect(s1, 4.65, 4.25, 8.0, 2.35, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
    add_textbox(
        s1, 4.95, 4.42, 7.5, 2.05,
        "Sinh viên thực hiện:  Nguyễn Phương Kiệt  (MSSV: 0023413394)\n"
        "Lớp:                            ĐHCNTT23A-CS\n"
        "Ngành:                        Khoa học máy tính\n"
        "Giảng viên hướng dẫn: ThS. Trần Kim Hương",
        size=16, bold=True, color=TEXT_DARK, line_spacing=1.45,
    )
    add_textbox(s1, 11.2, 7.05, 1.8, 0.32, f"Trang 1 / {TOTAL_SLIDES}", size=11.5, bold=True, color=OCEAN_DARK, align=PP_ALIGN.RIGHT)

    # ==========================================================
    # SLIDE 2: NỘI DUNG TRÌNH BÀY (AGENDA)
    # ==========================================================
    s2 = prs.slides.add_slide(blank_layout)
    add_chrome(s2, "NỘI DUNG TRÌNH BÀY", "Tổng quan lộ trình báo cáo dự án IT-Hub", 2)

    agenda = [
        ("01", "Mở đầu & Đặt vấn đề", "Thực trạng học tập CNTT, mục tiêu, phạm vi và phương pháp nghiên cứu."),
        ("02", "Cơ sở lý thuyết & Công nghệ", "Kiến trúc RESTful API, ReactJS, Node.js, PostgreSQL 16 (pg_trgm), JWT & AI Cache."),
        ("03", "Phân tích & Thiết kế hệ thống", "Ma trận phân quyền RBAC, Use Case, ERD, Logical Schema 13 bảng và DFD."),
        ("04", "Sản phẩm Demo & Điểm mới", "Giao diện cộng đồng, Xem trước PDF/DOCX, Dashboard Admin, Excel & Trợ lý AI 500 câu."),
        ("05", "Kết luận & Hướng phát triển", "Kết quả đạt được, hạn chế hiện tại và định hướng nâng cấp hệ thống."),
    ]
    for i, (num, head, desc) in enumerate(agenda):
        y = 1.45 + i * 1.05
        add_rect(s2, 0.8, y, 1.1, 0.82, OCEAN_MAIN, rounded=True)
        add_textbox(s2, 0.8, y + 0.14, 1.1, 0.55, num, size=22, bold=True, color=WHITE, align=PP_ALIGN.CENTER)
        add_rect(s2, 2.05, y, 10.45, 0.82, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
        add_textbox(s2, 2.25, y + 0.06, 10.0, 0.35, head, size=17, bold=True, color=OCEAN_DARK)
        add_textbox(s2, 2.25, y + 0.42, 10.0, 0.35, desc, size=13.5, color=TEXT_MUTED)

    # ==========================================================
    # SLIDE 3: ĐẶT VẤN ĐỀ & MỤC TIÊU ĐỀ TÀI
    # ==========================================================
    s3 = prs.slides.add_slide(blank_layout)
    add_chrome(s3, "PHẦN MỘT: MỞ ĐẦU", "Đặt vấn đề, Ý nghĩa thực tiễn & Mục tiêu đề tài", 3)

    # Cột trái: Đặt vấn đề
    add_rect(s3, 0.6, 1.4, 5.85, 5.3, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
    add_rect(s3, 0.6, 1.4, 5.85, 0.55, OCEAN_MAIN, rounded=True)
    add_textbox(s3, 0.8, 1.47, 5.4, 0.4, "1. Đặt vấn đề & Thực trạng", size=17, bold=True, color=WHITE)
    add_bullets(s3, 0.8, 2.15, 5.45, 4.3, [
        ("Kênh trao đổi rời rạc: ", "Sinh viên thường hỏi đáp qua nhóm chat nên bài viết nhanh bị trôi, khó tìm lại theo chuyên mục."),
        ("Thiếu công cụ chuyên ngành: ", "Không hỗ trợ định dạng mã nguồn (code block), đánh dấu câu trả lời đúng (Best Answer)."),
        ("Thiếu kiểm duyệt học thuật: ", "Các nền tảng công cộng (Viblo, Stack Overflow) chưa gắn với bối cảnh đào tạo và kiểm duyệt của Giảng viên tại Khoa."),
        ("Nhu cầu quản lý thực tế: ", "Cần công cụ thống kê số liệu thật và xuất/nhập báo cáo Excel phục vụ công tác quản lý."),
    ], size=14.5, space_after=10)

    # Cột phải: Mục tiêu đề tài
    add_rect(s3, 6.85, 1.4, 5.85, 5.3, WHITE, border_color=OCEAN_MAIN, rounded=True)
    add_rect(s3, 6.85, 1.4, 5.85, 0.55, OCEAN_DARK, rounded=True)
    add_textbox(s3, 7.05, 1.47, 5.4, 0.4, "2. Mục tiêu & Phạm vi đề tài", size=17, bold=True, color=WHITE)
    add_bullets(s3, 7.05, 2.15, 5.45, 4.3, [
        ("Mô hình cộng đồng CNTT: ", "Kết hợp Blog kỹ thuật (Markdown, nhiều ảnh) và Diễn đàn hỏi đáp Q&A có tính điểm uy tín."),
        ("Phân quyền RBAC 4 vai trò: ", "Khách, Sinh viên, Giảng viên và Admin; kiểm duyệt bài viết chặt chẽ trước khi xuất bản."),
        ("Kho tài liệu trực tuyến: ", "Hỗ trợ chia sẻ, tải xuống chuẩn tên tiếng Việt và xem trước PDF/DOCX/TXT trực tiếp."),
        ("Dashboard Admin & Excel: ", "Thống kê biểu đồ dữ liệu thật từ PostgreSQL, Import/Export file .xlsx."),
        ("Trợ lý AI tiết kiệm tài nguyên: ", "Kho 500 câu hỏi sẵn trên DB kết hợp Gemini API & Smart Cache."),
    ], size=14.5, space_after=8)

    # ==========================================================
    # SLIDE 4: CÔNG NGHỆ & KIẾN TRÚC HỆ THỐNG
    # ==========================================================
    s4 = prs.slides.add_slide(blank_layout)
    add_chrome(s4, "CƠ SỞ LÝ THUYẾT & CÔNG NGHỆ", "Kiến trúc tách biệt Frontend – Backend (RESTful API)", 4)

    cards = [
        ("Frontend (SPA)", OCEAN_MAIN, [
            "ReactJS 18 + TypeScript + Vite",
            "Tailwind CSS (tông Xanh biển – Trắng)",
            "React Markdown + Remark GFM (Code block)",
            "Recharts (vẽ biểu đồ dữ liệu thật)",
            "Lucide React (bộ icon hiện đại)",
        ]),
        ("Backend (RESTful API)", OCEAN_DARK, [
            "Node.js + Express + TypeScript",
            "Prisma ORM (an toàn kiểu, chống SQLi)",
            "Zod (validate đầu vào chặt chẽ)",
            "Multer + Mammoth (ảnh, PDF, xem DOCX)",
            "ExcelJS + Swagger (OpenAPI Docs)",
        ]),
        ("Cơ sở dữ liệu (PostgreSQL 16)", RGBColor(13, 148, 136), [
            "13 bảng quan hệ chuẩn hóa 3NF",
            "Extension uuid-ossp & pg_trgm",
            "Chỉ mục GIN tăng tốc tìm kiếm gần đúng",
            "Lưu trữ mảng ảnh TEXT[] và Cache AI",
            "Đảm bảo tính chất ACID giao dịch",
        ]),
        ("Bảo mật & Trí tuệ nhân tạo", RGBColor(109, 40, 217), [
            "JWT (Access 15m + Refresh Token 7d)",
            "Băm mật khẩu một chiều Bcryptjs",
            "Lọc thẻ HTML/XSS (stripHtmlTags)",
            "Google Gemini API (dự phòng model)",
            "Khống chế maxOutputTokens + Smart Cache",
        ]),
    ]
    coords = [(0.6, 1.45), (6.8, 1.45), (0.6, 4.25), (6.8, 4.25)]
    for (title, col, lines), (cx, cy) in zip(cards, coords):
        add_rect(s4, cx, cy, 5.9, 2.55, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
        add_rect(s4, cx, cy, 5.9, 0.48, col, rounded=True)
        add_textbox(s4, cx + 0.18, cy + 0.06, 5.5, 0.36, title, size=16, bold=True, color=WHITE)
        add_bullets(s4, cx + 0.18, cy + 0.58, 5.55, 1.85, lines, size=13.5, space_after=4)

    # ==========================================================
    # SLIDE 5: PHÂN QUYỀN RBAC & SƠ ĐỒ USE CASE
    # ==========================================================
    s5 = prs.slides.add_slide(blank_layout)
    add_chrome(s5, "PHÂN TÍCH HỆ THỐNG", "Phân quyền người dùng (RBAC) & Sơ đồ Ca sử dụng", 5)

    add_rect(s5, 0.5, 1.35, 5.0, 5.45, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
    add_textbox(s5, 0.7, 1.48, 4.6, 0.4, "4 Vai trò trong hệ thống", size=16.5, bold=True, color=OCEAN_DARK)
    add_bullets(s5, 0.7, 1.98, 4.6, 4.7, [
        ("Khách (Guest): ", "Xem bài viết, hỏi đáp công khai, tìm kiếm, xem trước (PDF/DOCX) & tải tài liệu, hỏi Trợ lý AI."),
        ("Sinh viên (STUDENT): ", "Đăng bài Blog (nhiều ảnh), đặt câu hỏi Q&A (chờ Admin duyệt), chỉnh sửa bài, bình luận, Vote, Bookmark, chọn Best Answer cho câu hỏi của mình."),
        ("Giảng viên (LECTURER): ", "Upload tài liệu duyệt ngay, chọn Best Answer hỗ trợ sinh viên, duyệt bài/tài liệu & Export báo cáo Excel."),
        ("Quản trị viên (ADMIN): ", "Toàn quyền: đăng bài xuất bản ngay, quản lý tài khoản (phân quyền/khóa), Import Excel & xem thống kê."),
    ], size=13.5, space_after=9)

    add_img_card(s5, 5.75, 1.35, 7.05, 5.45, "fig1_usecase.png", "Hình 1: Sơ đồ Ca sử dụng hệ thống IT-Hub (Use Case Diagram)")

    # ==========================================================
    # SLIDE 6: THIẾT KẾ CƠ SỞ DỮ LIỆU (13 BẢNG POSTGRESQL)
    # ==========================================================
    s6 = prs.slides.add_slide(blank_layout)
    add_chrome(s6, "THIẾT KẾ CƠ SỞ DỮ LIỆU", "Sơ đồ Quan hệ Luận lý (Logical Schema – 13 bảng PostgreSQL 16)", 6)

    add_img_card(s6, 0.5, 1.32, 8.6, 5.55, "fig3_logical.png", "Hình 2: Sơ đồ thiết kế quan hệ luận lý 13 bảng chuẩn hóa 3NF")

    add_rect(s6, 9.3, 1.32, 3.55, 5.55, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
    add_textbox(s6, 9.5, 1.48, 3.2, 0.4, "Tổ chức 13 bảng dữ liệu", size=15.5, bold=True, color=OCEAN_DARK)
    add_bullets(s6, 9.48, 1.98, 3.2, 4.75, [
        ("Nhóm Người dùng: ", "users, notifications, reports."),
        ("Nhóm Nội dung: ", "categories, tags, post_tags, posts (mảng ảnh TEXT[]), comments (đa cấp)."),
        ("Nhóm Học liệu: ", "documents (lưu tên UTF-8, lượt tải, trạng thái)."),
        ("Nhóm Tương tác: ", "votes (+1/-1), bookmarks."),
        ("Nhóm AI Cache: ", "ai_knowledge_base (500+ câu, GIN pg_trgm) & ai_post_cache."),
    ], size=13, space_after=9)

    # ==========================================================
    # SLIDE 7: LUỒNG XỬ LÝ TRỢ LÝ AI 3 TẦNG & SMART CACHE
    # ==========================================================
    s7 = prs.slides.add_slide(blank_layout)
    add_chrome(s7, "ĐIỂM MỚI CỦA ĐỀ TÀI", "Kiến trúc Trợ lý AI CNTT 3 tầng & Smart Cache tiết kiệm Token", 7)

    add_img_card(s7, 0.5, 1.35, 7.85, 5.45, "fig5_ai_flow.png", "Hình 3: Sơ đồ luồng xử lý Trợ lý AI 3 tầng & Smart Cache")

    add_rect(s7, 8.55, 1.35, 4.25, 5.45, WHITE, border_color=OCEAN_MAIN, rounded=True)
    add_rect(s7, 8.55, 1.35, 4.25, 0.52, OCEAN_DARK, rounded=True)
    add_textbox(s7, 8.75, 1.42, 3.85, 0.38, "Cơ chế tối ưu tài nguyên", size=15.5, bold=True, color=WHITE)
    add_bullets(s7, 8.72, 2.02, 3.9, 4.65, [
        ("Tầng 1 (0 token): ", "Chặn nhanh các câu hỏi ngoài lề rõ ràng (ăn uống, thời tiết, bóng đá...) bằng 1 dòng từ chối lịch sự."),
        ("Tầng 2 (0 token): ", "Tra cứu Kho 500 câu hỏi chuyên ngành trên PostgreSQL bằng hàm similarity() (pg_trgm). Khớp là trả lời ngay (<10ms)."),
        ("Tầng 3 (Gemini API): ", "Chỉ gọi AI với kiến thức CNTT mới, giới hạn maxOutputTokens & tự đổi model dự phòng nếu quá tải."),
        ("Tự học & Lưu trữ: ", "Câu trả lời mới được lưu vào PostgreSQL (~1–2KB/câu) để tái sử dụng cho người sau."),
    ], size=13, space_after=8)

    # ==========================================================
    # SLIDE 8: GIAO DIỆN CỘNG ĐỒNG (TRANG CHỦ & CHI TIẾT)
    # ==========================================================
    s8 = prs.slides.add_slide(blank_layout)
    add_chrome(s8, "XÂY DỰNG CHƯƠNG TRÌNH", "Giao diện Trang chủ Cộng đồng & Chi tiết Bài viết", 8)

    add_img_card(s8, 0.5, 1.35, 6.05, 4.5, "ui_home.png", "Hình 4: Trang chủ lọc theo chuyên mục, Tags & lưới ảnh")
    add_img_card(s8, 6.78, 1.35, 6.05, 4.5, "ui_post_detail.png", "Hình 5: Chi tiết bài viết Markdown, Upvote & Best Answer")

    add_rect(s8, 0.5, 6.0, 12.33, 0.92, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
    add_textbox(
        s8, 0.7, 6.08, 11.9, 0.75,
        "• Hỗ trợ soạn thảo Markdown có Code Block, tải tối đa 10 ảnh (Lightbox xem ảnh), chỉnh sửa bài chính chủ.\n"
        "• Hệ thống Điểm uy tín tự động: +5 (duyệt bài), +2 (Upvote), +15 (Best Answer), -1 (Downvote).",
        size=13.5, color=TEXT_DARK, line_spacing=1.3,
    )

    # ==========================================================
    # SLIDE 9: KHO TÀI LIỆU & TRỢ LÝ AI
    # ==========================================================
    s9 = prs.slides.add_slide(blank_layout)
    add_chrome(s9, "XÂY DỰNG CHƯƠNG TRÌNH", "Giao diện Kho Tài liệu (Xem trước PDF/DOCX) & Trợ lý AI", 9)

    add_img_card(s9, 0.5, 1.35, 6.05, 4.5, "ui_documents.png", "Hình 6: Kho tài liệu học tập CNTT (file thực tế & xem trước)")
    add_img_card(s9, 6.78, 1.35, 6.05, 4.5, "ui_ai.png", "Hình 7: Trợ lý Hỏi đáp Kiến thức CNTT")

    add_rect(s9, 0.5, 6.0, 12.33, 0.92, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
    add_textbox(
        s9, 0.7, 6.08, 11.9, 0.75,
        "• Kho tài liệu: Sửa triệt để lỗi font tên file tiếng Việt (UTF-8), xem trước trực tiếp PDF (Blob), Word .docx (Mammoth) & TXT/MD.\n"
        "• Trợ lý AI: Tích hợp nút Tóm tắt AI trên bài viết (có cache) và trang Hỏi đáp CNTT thông minh.",
        size=13.5, color=TEXT_DARK, line_spacing=1.3,
    )

    # ==========================================================
    # SLIDE 10: DASHBOARD QUẢN TRỊ — TỔNG QUAN & THỐNG KÊ
    # ==========================================================
    s10 = prs.slides.add_slide(blank_layout)
    add_chrome(s10, "DASHBOARD QUẢN TRỊ (/admin)", "Tổng quan hệ thống & Biểu đồ Thống kê dữ liệu thật", 10)

    add_img_card(s10, 0.5, 1.35, 6.05, 4.5, "ui_admin_overview.png", "Hình 8: Tổng quan số liệu & Bài viết chờ duyệt")
    add_img_card(s10, 6.78, 1.35, 6.05, 4.5, "ui_admin_analytics.png", "Hình 9: Biểu đồ Recharts truy vấn trực tiếp từ PostgreSQL")

    add_rect(s10, 0.5, 6.0, 12.33, 0.92, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
    add_textbox(
        s10, 0.7, 6.08, 11.9, 0.75,
        "• Tách biệt hoàn toàn giao diện Dashboard riêng cho Admin & Giảng viên.\n"
        "• Thống kê 100% dữ liệu thật: Xu hướng theo tháng, Phân bố theo 5 chuyên mục, Top Tags & Top thành viên đóng góp.",
        size=13.5, color=TEXT_DARK, line_spacing=1.3,
    )

    # ==========================================================
    # SLIDE 11: QUẢN LÝ NỘI DUNG, TÀI KHOẢN & EXCEL
    # ==========================================================
    s11 = prs.slides.add_slide(blank_layout)
    add_chrome(s11, "DASHBOARD QUẢN TRỊ (/admin)", "Quản lý Tài khoản, Duyệt bài & Import/Export Excel (.xlsx)", 11)

    add_img_card(s11, 0.5, 1.35, 6.05, 4.5, "ui_admin_users.png", "Hình 10: Quản lý tài khoản, phân quyền & khóa/mở khóa")
    add_img_card(s11, 6.78, 1.35, 6.05, 4.5, "ui_admin_excel.png", "Hình 11: Xuất báo cáo thống kê & Import tài khoản hàng loạt")

    add_rect(s11, 0.5, 6.0, 12.33, 0.92, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
    add_textbox(
        s11, 0.7, 6.08, 11.9, 0.75,
        "• Import Excel: Tải file mẫu .xlsx, kiểm tra lỗi từng dòng (trùng email, sai họ tên, sai vai trò) trước khi nạp DB.\n"
        "• Export Excel: Xuất báo cáo hoạt động 2 sheet (theo chuyên mục & chi tiết bài viết) theo khoảng thời gian.",
        size=13.5, color=TEXT_DARK, line_spacing=1.3,
    )

    # ==========================================================
    # SLIDE 12: BẢO MẬT, BẪY LỖI & ĐIỂM NỔI BẬT
    # ==========================================================
    s12 = prs.slides.add_slide(blank_layout)
    add_chrome(s12, "BẢO MẬT & CHẤT LƯỢNG HỆ THỐNG", "Bẫy lỗi dữ liệu đầu vào, Bảo mật & Các điểm nổi bật", 12)

    cols = [
        ("Bẫy lỗi & Lọc mã độc", OCEAN_MAIN, [
            ("Họ tên Unicode: ", "Regex /^[\\p{L}\\s.]+$/u chặn số/ký tự lạ nhưng vẫn hỗ trợ học vị (TS., ThS.)."),
            ("Chống XSS: ", "stripHtmlTags & sanitizeMarkdownContent lọc <script>, <div>, <iframe>... mà vẫn giữ nguyên code block."),
            ("Validate đa tầng: ", "Kiểm tra đồng thời ở React Form và Zod Schema tại Express API."),
        ]),
        ("Bảo mật & Phân quyền", OCEAN_DARK, [
            ("Mật khẩu & Token: ", "Băm Bcryptjs, JWT Access/Refresh Token, chống tự khóa/hạ quyền Admin."),
            ("Chống SQL Injection: ", "Sử dụng Prisma ORM truy vấn tham số hóa hoàn toàn."),
            ("Kiểm soát Upload: ", "Giới hạn dung lượng (5MB ảnh, 20MB tài liệu) và kiểm tra phần mở rộng."),
        ]),
        ("Tính mới & Thực tiễn", RGBColor(13, 148, 136), [
            ("Trợ lý AI 3 tầng: ", "Kho 500 câu + Smart Cache PostgreSQL giúp phản hồi nhanh và tiết kiệm token."),
            ("Xem trước tài liệu: ", "Đọc trực tiếp PDF, DOCX (Mammoth), TXT/MD trên trình duyệt."),
            ("Quy trình chuẩn: ", "Duyệt bài viết bắt buộc qua Admin, ghép nối chặt chẽ với Dashboard thống kê thật."),
        ]),
    ]
    for idx, (ctitle, ccol, citems) in enumerate(cols):
        x = 0.5 + idx * 4.18
        add_rect(s12, x, 1.45, 3.98, 5.25, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
        add_rect(s12, x, 1.45, 3.98, 0.55, ccol, rounded=True)
        add_textbox(s12, x + 0.15, 1.53, 3.68, 0.4, ctitle, size=15.5, bold=True, color=WHITE, align=PP_ALIGN.CENTER)
        add_bullets(s12, x + 0.15, 2.15, 3.68, 4.4, citems, size=13.2, space_after=10)

    # ==========================================================
    # SLIDE 13: KẾT QUẢ, HẠN CHẾ & HƯỚNG PHÁT TRIỂN
    # ==========================================================
    s13 = prs.slides.add_slide(blank_layout)
    add_chrome(s13, "PHẦN BA: KẾT LUẬN", "Kết quả đạt được, Hạn chế & Hướng phát triển", 13)

    con_cols = [
        ("1. Kết quả đạt được", OCEAN_MAIN, [
            "Hoàn thiện 100% các chức năng cốt lõi: Blog nhiều ảnh, Q&A Best Answer, Kho tài liệu xem trước PDF/DOCX, Phân quyền RBAC.",
            "Xây dựng Dashboard Quản trị tách biệt với biểu đồ dữ liệu thật và Import/Export Excel.",
            "Tích hợp thành công Trợ lý AI CNTT với kho 500 câu hỏi mẫu & Smart Cache tiết kiệm tài nguyên.",
        ]),
        ("2. Hạn chế", RGBColor(217, 119, 6), [
            "Thông báo tương tác hiện cập nhật khi chuyển trang hoặc tải lại, chưa đẩy tức thì qua WebSocket.",
            "Tài liệu và ảnh đang lưu trữ trên ổ đĩa máy chủ cục bộ, chưa tích hợp lưu trữ đám mây (S3/Cloudinary).",
        ]),
        ("3. Hướng phát triển", RGBColor(13, 148, 136), [
            "Tích hợp Socket.IO để thông báo và bình luận theo thời gian thực (Real-time).",
            "Xây dựng tính năng Lộ trình học tập (Series) theo môn học và hệ thống Huy hiệu tự động.",
            "Nâng cấp tìm kiếm ngữ nghĩa với pgvector trên PostgreSQL và triển khai lên Cloud (Vercel, Render, Neon).",
        ]),
    ]
    for idx, (ctitle, ccol, citems) in enumerate(con_cols):
        x = 0.5 + idx * 4.18
        add_rect(s13, x, 1.45, 3.98, 5.25, WHITE, border_color=ccol, rounded=True)
        add_rect(s13, x, 1.45, 3.98, 0.55, ccol, rounded=True)
        add_textbox(s13, x + 0.15, 1.53, 3.68, 0.4, ctitle, size=16, bold=True, color=WHITE, align=PP_ALIGN.CENTER)
        add_bullets(s13, x + 0.15, 2.15, 3.68, 4.4, citems, size=13.5, space_after=10)

    # ==========================================================
    # SLIDE 14: LỜI CẢM ƠN (SLIDE CUỐI)
    # ==========================================================
    s14 = prs.slides.add_slide(blank_layout)
    set_bg(s14, OCEAN_DARK)
    add_rect(s14, 0, 0, 13.333, 0.14, OCEAN_MED)
    add_rect(s14, 0, 7.36, 13.333, 0.14, OCEAN_MED)

    # Card trắng ở giữa nổi bật trên nền xanh biển
    add_rect(s14, 1.2, 0.95, 10.93, 5.55, WHITE, rounded=True)
    if os.path.exists(LOGO_PATH):
        s14.shapes.add_picture(LOGO_PATH, Inches(5.96), Inches(1.22), width=Inches(1.4), height=Inches(1.4))

    add_textbox(
        s14, 1.6, 2.75, 10.13, 0.85,
        "TRÂN TRỌNG CẢM ƠN QUÝ THẦY, CÔ ĐÃ LẮNG NGHE!",
        size=28, bold=True, color=OCEAN_DARK, align=PP_ALIGN.CENTER,
    )
    add_rect(s14, 4.9, 3.65, 3.5, 0.05, OCEAN_MAIN)
    add_textbox(
        s14, 1.8, 3.92, 9.7, 1.15,
        "Rất mong nhận được những ý kiến đóng góp quý báu từ Quý Thầy, Cô\n"
        "để đề tài Niên luận CNPM được hoàn thiện hơn.",
        size=17, italic=True, color=TEXT_MUTED, align=PP_ALIGN.CENTER, line_spacing=1.4,
    )
    add_rect(s14, 2.7, 5.18, 7.93, 0.95, OCEAN_BG, border_color=BORDER_SOFT, rounded=True)
    add_textbox(
        s14, 2.9, 5.28, 7.53, 0.78,
        "Sinh viên: Nguyễn Phương Kiệt (0023413394)  |  Lớp: ĐHCNTT23A-CS\n"
        "Giảng viên hướng dẫn: ThS. Trần Kim Hương  |  Khoa Công nghệ & Kỹ thuật",
        size=14, bold=True, color=OCEAN_DARK, align=PP_ALIGN.CENTER, line_spacing=1.35,
    )
    add_textbox(s14, 11.2, 6.90, 1.8, 0.32, f"Trang 14 / {TOTAL_SLIDES}", size=11.5, bold=True, color=OCEAN_LIGHT, align=PP_ALIGN.RIGHT)

    prs.save(OUTPUT_PPTX)
    print(f"Generated PowerPoint successfully: {OUTPUT_PPTX}")


if __name__ == "__main__":
    main()
