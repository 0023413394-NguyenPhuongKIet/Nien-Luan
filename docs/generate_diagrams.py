import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.patches import FancyBboxPatch, Circle, Ellipse

OUT_DIR = r"d:\NienLuan\docs\images"
os.makedirs(OUT_DIR, exist_ok=True)

plt.rcParams["font.family"] = "DejaVu Sans"


def setup_canvas(figsize=(12, 7.5), title=""):
    fig, ax = plt.subplots(figsize=figsize, dpi=220)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")
    fig.patch.set_facecolor("white")
    if title:
        ax.text(
            50,
            96,
            title,
            ha="center",
            va="center",
            fontsize=14,
            fontweight="bold",
            color="#075985",
        )
    return fig, ax


def draw_box(ax, x, y, w, h, title="", lines=None, header_color="#0284c7", body_color="#f0f9ff", border_color="#0369a1"):
    # Main box
    box = FancyBboxPatch(
        (x, y),
        w,
        h,
        boxstyle="round,pad=0.3,rounding_size=1.2",
        facecolor=body_color,
        edgecolor=border_color,
        linewidth=1.5,
    )
    ax.add_patch(box)

    if title and lines is not None:
        hh = min(5.5, h * 0.28)
        hdr = FancyBboxPatch(
            (x, y + h - hh),
            w,
            hh,
            boxstyle="round,pad=0.3,rounding_size=1.0",
            facecolor=header_color,
            edgecolor=border_color,
            linewidth=1.2,
        )
        ax.add_patch(hdr)
        ax.text(
            x + w / 2,
            y + h - hh / 2,
            title,
            ha="center",
            va="center",
            fontsize=9.5,
            fontweight="bold",
            color="white",
        )
        body_text = "\n".join(lines)
        ax.text(
            x + 1.2,
            y + h - hh - 1.5,
            body_text,
            ha="left",
            va="top",
            fontsize=8,
            color="#1e293b",
            linespacing=1.45,
        )
    elif title:
        ax.text(
            x + w / 2,
            y + h / 2,
            title,
            ha="center",
            va="center",
            fontsize=9.5,
            fontweight="bold",
            color="#0c4a6e",
        )


def draw_actor(ax, cx, cy, label, color="#0284c7"):
    # Head
    ax.add_patch(Circle((cx, cy + 4.5), 1.8, facecolor="white", edgecolor=color, linewidth=1.8))
    # Body
    ax.plot([cx, cx], [cy + 2.7, cy - 1.5], color=color, linewidth=1.8)
    # Arms
    ax.plot([cx - 2.4, cx + 2.4], [cy + 1.3, cy + 1.3], color=color, linewidth=1.8)
    # Legs
    ax.plot([cx, cx - 2.0], [cy - 1.5, cy - 5.0], color=color, linewidth=1.8)
    ax.plot([cx, cx + 2.0], [cy - 1.5, cy - 5.0], color=color, linewidth=1.8)
    ax.text(cx, cy - 7.3, label, ha="center", va="center", fontsize=9.5, fontweight="bold", color=color)


def draw_arrow(ax, x1, y1, x2, y2, label="", color="#0369a1", dashed=False, label_offset=(0, 0)):
    style = "--" if dashed else "-"
    ax.annotate(
        "",
        xy=(x2, y2),
        xytext=(x1, y1),
        arrowprops=dict(arrowstyle="-|>", color=color, lw=1.4, linestyle=style, shrinkA=2, shrinkB=2),
    )
    if label:
        mx, my = (x1 + x2) / 2 + label_offset[0], (y1 + y2) / 2 + label_offset[1]
        ax.text(
            mx,
            my,
            label,
            ha="center",
            va="center",
            fontsize=8,
            fontweight="bold",
            color=color,
            bbox=dict(boxstyle="round,pad=0.25", facecolor="white", edgecolor=color, lw=0.8),
        )


def gen_use_case():
    fig, ax = setup_canvas((12, 8), "SƠ ĐỒ CA SỬ DỤNG HỆ THỐNG IT-HUB (USE CASE DIAGRAM)")
    # System boundary
    boundary = FancyBboxPatch(
        (22, 6),
        56,
        83,
        boxstyle="round,pad=0.5,rounding_size=2",
        facecolor="#f8fafc",
        edgecolor="#075985",
        linewidth=2,
    )
    ax.add_patch(boundary)
    ax.text(50, 86, "HỆ THỐNG CHIA SẺ KIẾN THỨC CNTT (IT-HUB)", ha="center", va="center", fontsize=11, fontweight="bold", color="#075985")

    use_cases = [
        (50, 78, "Xem bài viết, Q&A, Tìm kiếm & Tải tài liệu"),
        (50, 68, "Đăng ký / Đăng nhập & Cập nhật hồ sơ"),
        (50, 58, "Đăng bài Blog (nhiều ảnh), Hỏi đáp Q&A, Bình luận"),
        (50, 48, "Upvote/Downvote, Bookmark, Tóm tắt & Hỏi Trợ lý AI"),
        (50, 38, "Upload tài liệu & Chọn Best Answer"),
        (50, 28, "Duyệt bài viết, Duyệt tài liệu & Xử lý báo cáo"),
        (50, 18, "Xem Thống kê biểu đồ & Export báo cáo Excel"),
        (50, 10, "Quản lý tài khoản (Phân quyền/Khóa) & Import Excel"),
    ]
    for ux, uy, ulabel in use_cases:
        el = Ellipse((ux, uy), 44, 6.8, facecolor="#e0f2fe", edgecolor="#0284c7", linewidth=1.4)
        ax.add_patch(el)
        ax.text(ux, uy, ulabel, ha="center", va="center", fontsize=8.8, fontweight="bold", color="#0c4a6e")

    # Actors
    draw_actor(ax, 10, 76, "Khách (Guest)", "#475569")
    draw_actor(ax, 10, 46, "Sinh viên", "#0284c7")
    draw_actor(ax, 90, 56, "Giảng viên", "#0d9488")
    draw_actor(ax, 90, 20, "Quản trị viên\n(Admin)", "#7c3aed")

    # Connections Guest
    ax.plot([13, 28], [76, 78], color="#475569", lw=1.2)
    ax.plot([13, 28], [74, 68], color="#475569", lw=1.2)

    # Connections Sinh vien
    for uy in [78, 68, 58, 48, 38]:
        ax.plot([13, 28], [46, uy], color="#0284c7", lw=1.2, linestyle="--")

    # Connections Giang vien
    for uy in [68, 58, 48, 38, 28, 18]:
        ax.plot([87, 72], [56, uy], color="#0d9488", lw=1.2, linestyle="--")

    # Connections Admin
    for uy in [68, 28, 18, 10]:
        ax.plot([87, 72], [20, uy], color="#7c3aed", lw=1.2, linestyle="--")

    fig.savefig(os.path.join(OUT_DIR, "fig1_usecase.png"), bbox_inches="tight", pad_inches=0.2)
    plt.close(fig)


def gen_erd():
    fig, ax = setup_canvas((12, 7.5), "SƠ ĐỒ THỰC THỂ MỐI QUAN HỆ (CONCEPTUAL ERD)")

    entities = [
        (4, 72, 18, 12, "USERS", "#0284c7", "#e0f2fe"),
        (4, 38, 18, 12, "CATEGORIES", "#0284c7", "#e0f2fe"),
        (4, 10, 18, 12, "TAGS", "#0284c7", "#e0f2fe"),
        (38, 55, 20, 14, "POSTS", "#0369a1", "#bae6fd"),
        (38, 20, 20, 13, "DOCUMENTS", "#0d9488", "#ccfbf1"),
        (74, 72, 22, 12, "COMMENTS", "#0284c7", "#e0f2fe"),
        (74, 48, 22, 12, "VOTES / BOOKMARKS", "#d97706", "#fef3c7"),
        (74, 24, 22, 12, "REPORTS / NOTIFS", "#dc2626", "#fee2e2"),
        (38, 80, 20, 10, "AI_KNOWLEDGE_BASE", "#7c3aed", "#ede9fe"),
    ]
    for x, y, w, h, name, ec, fc in entities:
        draw_box(ax, x, y, w, h, title=name, body_color=fc, border_color=ec)

    links = [
        (22, 76, 38, 64, "1 - N"),
        (22, 73, 38, 28, "1 - N"),
        (22, 44, 38, 59, "1 - N"),
        (22, 41, 38, 26, "1 - N"),
        (22, 16, 38, 56, "N - N"),
        (58, 64, 74, 76, "1 - N"),
        (58, 60, 74, 54, "1 - N"),
        (58, 57, 74, 30, "1 - N"),
        (48, 69, 48, 80, "Cache (post_id)"),
    ]
    for x1, y1, x2, y2, lbl in links:
        ax.plot([x1, x2], [y1, y2], color="#334155", lw=1.4)
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        ax.text(
            mx,
            my,
            lbl,
            ha="center",
            va="center",
            fontsize=7.5,
            fontweight="bold",
            color="#0f172a",
            bbox=dict(boxstyle="round,pad=0.2", facecolor="white", edgecolor="#64748b", lw=0.8),
        )

    fig.savefig(os.path.join(OUT_DIR, "fig2_erd.png"), bbox_inches="tight", pad_inches=0.2)
    plt.close(fig)


def gen_logical_schema():
    fig, ax = setup_canvas((13, 8.5), "SƠ ĐỒ THIẾT KẾ QUAN HỆ LUẬN LÝ (LOGICAL SCHEMA)")

    draw_box(
        ax, 3, 62, 24, 24,
        "USERS",
        ["• id (UUID, PK)", "• full_name, email (UNIQUE)", "• password_hash, role", "• member_code, reputation", "• is_active, created_at"],
        header_color="#0369a1",
    )
    draw_box(
        ax, 3, 33, 24, 18,
        "CATEGORIES",
        ["• id (SERIAL, PK)", "• name, slug (UNIQUE)", "• description"],
        header_color="#0284c7",
    )
    draw_box(
        ax, 3, 8, 24, 17,
        "TAGS",
        ["• id (SERIAL, PK)", "• name, slug (UNIQUE)"],
        header_color="#0284c7",
    )
    draw_box(
        ax, 38, 52, 26, 34,
        "POSTS",
        ["• id (UUID, PK)", "• title, slug, content", "• type (BLOG | QUESTION)", "• status (PENDING | PUBLISHED)", "• author_id (FK -> USERS)", "• category_id (FK -> CATEGORIES)", "• images (TEXT[]), view_count", "• accepted_comment_id (FK)"],
        header_color="#0c4a6e",
    )
    draw_box(
        ax, 38, 12, 26, 26,
        "DOCUMENTS",
        ["• id (UUID, PK)", "• title, file_url, file_name", "• file_type, file_size_bytes", "• download_count, status", "• uploader_id (FK -> USERS)", "• category_id (FK -> CATEGORIES)"],
        header_color="#0d9488", body_color="#f0fdfa", border_color="#0f766e",
    )
    draw_box(
        ax, 73, 62, 24, 24,
        "COMMENTS",
        ["• id (UUID, PK)", "• content", "• post_id (FK -> POSTS)", "• user_id (FK -> USERS)", "• parent_id (FK -> COMMENTS)"],
        header_color="#0284c7",
    )
    draw_box(
        ax, 73, 34, 24, 20,
        "VOTES & BOOKMARKS",
        ["• user_id (PK, FK -> USERS)", "• target_id / post_id (PK)", "• target_type, value (+1 / -1)"],
        header_color="#b45309", body_color="#fffbeb", border_color="#d97706",
    )
    draw_box(
        ax, 73, 8, 24, 20,
        "AI_KNOWLEDGE_BASE",
        ["• id (UUID, PK)", "• category, question, answer", "• source (SEED | AI_LEARNED)", "• tokens_used, hit_count"],
        header_color="#6d28d9", body_color="#f5f3ff", border_color="#7c3aed",
    )

    # Arrows
    draw_arrow(ax, 27, 75, 38, 75, "", "#0369a1", dashed=True)
    draw_arrow(ax, 27, 42, 38, 60, "", "#0284c7", dashed=True)
    draw_arrow(ax, 27, 38, 38, 25, "", "#0d9488", dashed=True)
    draw_arrow(ax, 27, 17, 38, 55, "post_tags", "#0284c7", dashed=True, label_offset=(0, -3))
    draw_arrow(ax, 64, 72, 73, 72, "", "#0284c7", dashed=True)
    draw_arrow(ax, 64, 58, 73, 44, "", "#d97706", dashed=True)

    fig.savefig(os.path.join(OUT_DIR, "fig3_logical.png"), bbox_inches="tight", pad_inches=0.2)
    plt.close(fig)


def gen_dfd():
    fig, ax = setup_canvas((12, 7.5), "SƠ ĐỒ LUỒNG DỮ LIỆU NGỮ CẢNH (CONTEXT DFD - LEVEL 0)")

    # Center process circle
    center = Circle((50, 48), 16, facecolor="#e0f2fe", edgecolor="#0c4a6e", linewidth=2.5)
    ax.add_patch(center)
    ax.text(50, 52, "0.0", ha="center", va="center", fontsize=12, fontweight="bold", color="#0c4a6e")
    ax.text(50, 45, "HỆ THỐNG\nCHIA SẺ KIẾN THỨC\nCNTT (IT-HUB)", ha="center", va="center", fontsize=10, fontweight="bold", color="#075985")

    # External entities
    draw_box(ax, 4, 68, 20, 12, "SINH VIÊN", body_color="#ffffff", border_color="#0284c7")
    draw_box(ax, 4, 18, 20, 12, "GIẢNG VIÊN", body_color="#ffffff", border_color="#0d9488")
    draw_box(ax, 76, 68, 20, 12, "KHÁCH (GUEST)", body_color="#ffffff", border_color="#475569")
    draw_box(ax, 76, 18, 20, 12, "QUẢN TRỊ VIÊN (ADMIN)", body_color="#ffffff", border_color="#7c3aed")

    draw_arrow(ax, 24, 76, 36, 58, "Bài viết, Q&A, Tài liệu, Câu hỏi AI", "#0284c7", label_offset=(-4, 3))
    draw_arrow(ax, 35, 53, 22, 68, "Kết quả duyệt, Điểm uy tín, Trả lời AI", "#0284c7", label_offset=(-5, -4))

    draw_arrow(ax, 24, 26, 35, 42, "Duyệt tài liệu, Best Answer, Bài giảng", "#0d9488", label_offset=(-4, 3))
    draw_arrow(ax, 36, 38, 24, 20, "Thống kê chuyên mục, Báo cáo Excel", "#0d9488", label_offset=(-3, -4))

    draw_arrow(ax, 76, 75, 64, 58, "Từ khóa tìm kiếm, Yêu cầu xem", "#475569", label_offset=(4, 3))
    draw_arrow(ax, 65, 53, 78, 68, "Bài viết công khai, Xem trước PDF/DOCX", "#475569", label_offset=(5, -4))

    draw_arrow(ax, 76, 26, 65, 42, "Duyệt bài, Phân quyền, Import Excel", "#7c3aed", label_offset=(4, 3))
    draw_arrow(ax, 64, 38, 76, 20, "Biểu đồ thống kê thật, File Excel, Report", "#7c3aed", label_offset=(4, -4))

    fig.savefig(os.path.join(OUT_DIR, "fig4_dfd.png"), bbox_inches="tight", pad_inches=0.2)
    plt.close(fig)


def gen_ai_flow():
    fig, ax = setup_canvas((12, 7.5), "SƠ ĐỒ LUỒNG XỬ LÝ TRỢ LÝ AI 3 TẦNG & SMART CACHE")

    draw_box(ax, 36, 80, 28, 9, "Người dùng gửi câu hỏi tại /ai-assistant", body_color="#e0f2fe", border_color="#0284c7")
    draw_box(ax, 34, 62, 32, 10, "Tầng 1: Bộ lọc Blacklist ngoài lề rõ ràng\n(Ăn uống, thời tiết, bóng đá, xổ số...)", body_color="#fffbeb", border_color="#d97706")
    draw_box(ax, 72, 62, 24, 10, "Từ chối lịch sự 1 dòng\n(0 token)", body_color="#fee2e2", border_color="#dc2626")

    draw_box(ax, 34, 42, 32, 11, "Tầng 2: Tra cứu Kho 500+ câu trên PostgreSQL\n(Chỉ mục GIN + hàm similarity pg_trgm)", body_color="#f0fdfa", border_color="#0d9488")
    draw_box(ax, 72, 42, 24, 11, "Trả lời ngay từ DB\nTăng hit_count (0 token)", body_color="#dcfce7", border_color="#16a34a")

    draw_box(ax, 34, 22, 32, 11, "Tầng 3: Gọi Google Gemini API\n(Giới hạn maxOutputTokens + Dự phòng model)", body_color="#ede9fe", border_color="#7c3aed")
    draw_box(ax, 72, 22, 24, 11, "Kiến thức CNTT mới:\nLưu vào DB + Trả lời", body_color="#bae6fd", border_color="#0369a1")

    draw_box(ax, 4, 22, 23, 11, "AI phân loại ngoài CNTT:\nTừ chối lịch sự 1 dòng", body_color="#fee2e2", border_color="#dc2626")

    draw_arrow(ax, 50, 80, 50, 72, "", "#0284c7")
    draw_arrow(ax, 66, 67, 72, 67, "Khớp", "#dc2626")
    draw_arrow(ax, 50, 62, 50, 53, "Hợp lệ", "#0284c7")
    draw_arrow(ax, 66, 47, 72, 47, "Tìm thấy", "#16a34a")
    draw_arrow(ax, 50, 42, 50, 33, "Chưa có", "#7c3aed")
    draw_arrow(ax, 66, 27, 72, 27, "CNTT", "#0369a1")
    draw_arrow(ax, 34, 27, 27, 27, "Ngoài lề", "#dc2626")

    fig.savefig(os.path.join(OUT_DIR, "fig5_ai_flow.png"), bbox_inches="tight", pad_inches=0.2)
    plt.close(fig)


if __name__ == "__main__":
    gen_use_case()
    gen_erd()
    gen_logical_schema()
    gen_dfd()
    gen_ai_flow()
    print("Generated 5 system diagrams successfully!")
