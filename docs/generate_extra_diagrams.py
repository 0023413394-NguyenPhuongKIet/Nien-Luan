import os
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Circle

OUT_DIR = r"d:\NienLuan\docs\images"
os.makedirs(OUT_DIR, exist_ok=True)
plt.rcParams["font.family"] = "DejaVu Sans"


def setup_canvas(figsize=(13, 8.2), title=""):
    fig, ax = plt.subplots(figsize=figsize, dpi=220)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")
    fig.patch.set_facecolor("white")
    if title:
        ax.text(
            50, 96, title,
            ha="center", va="center",
            fontsize=14, fontweight="bold", color="#075985",
        )
    return fig, ax


def draw_tbl(ax, x, y, w, h, name, pk, fk="", ec="#0369a1", fc="#f0f9ff"):
    box = FancyBboxPatch(
        (x, y), w, h,
        boxstyle="round,pad=0.3,rounding_size=1.2",
        facecolor=fc, edgecolor=ec, linewidth=1.8,
    )
    ax.add_patch(box)
    ax.text(x + w / 2, y + h - 3.2, name, ha="center", va="center", fontsize=9.2, fontweight="bold", color=ec)
    ax.plot([x + 0.8, x + w - 0.8], [y + h - 5.6, y + h - 5.6], color=ec, lw=1.0, alpha=0.5)
    body = f"PK: {pk}"
    if fk:
        body += f"\nFK: {fk}"
    ax.text(x + w / 2, y + (h - 5.6) / 2, body, ha="center", va="center", fontsize=7.6, color="#1e293b", linespacing=1.45)


def draw_rel(ax, x1, y1, x2, y2, label="", color="#0369a1", lo=(0, 0)):
    ax.annotate(
        "", xy=(x2, y2), xytext=(x1, y1),
        arrowprops=dict(arrowstyle="-|>", color=color, lw=1.5, shrinkA=2, shrinkB=2),
    )
    if label:
        mx, my = (x1 + x2) / 2 + lo[0], (y1 + y2) / 2 + lo[1]
        ax.text(
            mx, my, label, ha="center", va="center", fontsize=7, fontweight="bold", color=color,
            bbox=dict(boxstyle="round,pad=0.2", facecolor="white", edgecolor=color, lw=0.8),
        )


def gen_physical():
    fig, ax = setup_canvas((13.5, 8.5), "SƠ ĐỒ LIÊN KẾT KHÓA NGOẠI VẬT LÝ (PHYSICAL DATABASE RELATIONS)")

    # Row 1: categories, users, tags
    draw_tbl(ax, 4, 72, 22, 14, "categories", "id (SERIAL)", "", "#0284c7", "#e0f2fe")
    draw_tbl(ax, 38, 72, 24, 15, "users", "id (UUID)", "", "#0369a1", "#dbeafe")
    draw_tbl(ax, 74, 72, 22, 14, "tags", "id (SERIAL)", "", "#0284c7", "#e0f2fe")

    # Row 2: documents, posts, post_tags
    draw_tbl(ax, 4, 42, 22, 16, "documents", "id (UUID)", "uploader_id, category_id", "#0d9488", "#ccfbf1")
    draw_tbl(ax, 38, 40, 24, 18, "posts", "id (UUID)", "author_id, category_id\naccepted_comment_id", "#0c4a6e", "#bae6fd")
    draw_tbl(ax, 74, 42, 22, 15, "post_tags", "post_id, tag_id", "post_id -> posts\ntag_id -> tags", "#0284c7", "#f0f9ff")

    # Row 3: notifications/reports, comments, votes/bookmarks
    draw_tbl(ax, 4, 10, 22, 17, "reports / notifications", "id (UUID)", "reporter_id / user_id\nresolved_by -> users", "#dc2626", "#fee2e2")
    draw_tbl(ax, 38, 10, 24, 17, "comments", "id (UUID)", "post_id -> posts\nuser_id -> users, parent_id", "#0284c7", "#e0f2fe")
    draw_tbl(ax, 74, 10, 22, 17, "votes / bookmarks", "(user_id, target_id)", "user_id -> users\npost_id -> posts", "#b45309", "#fef3c7")

    # Relations
    draw_rel(ax, 15, 72, 15, 58, "FK: category_id", "#0d9488", (0, 0))
    draw_rel(ax, 26, 76, 38, 52, "FK: category_id", "#0284c7", (-1.5, 2))
    draw_rel(ax, 41, 72, 22, 58, "FK: uploader_id", "#0d9488", (-1, 1.5))
    draw_rel(ax, 50, 72, 50, 58, "FK: author_id", "#0369a1", (0, 0))
    draw_rel(ax, 85, 72, 85, 57, "FK: tag_id", "#0284c7", (0, 0))
    draw_rel(ax, 62, 50, 74, 50, "FK: post_id", "#0284c7", (0, 2.2))
    draw_rel(ax, 50, 40, 50, 27, "FK: post_id", "#0284c7", (0, 0))
    draw_rel(ax, 62, 43, 76, 27, "FK: post_id", "#b45309", (2, 1.5))
    draw_rel(ax, 38, 74, 12, 27, "FK: user_id", "#dc2626", (-3.5, -2))

    # Note box for AI cache
    note = FancyBboxPatch(
        (28, 1.5), 44, 5.2,
        boxstyle="round,pad=0.25,rounding_size=0.8",
        facecolor="#f5f3ff", edgecolor="#7c3aed", linewidth=1.2,
    )
    ax.add_patch(note)
    ax.text(
        50, 4.1,
        "Bảng phụ AI: ai_knowledge_base (độc lập, GIN pg_trgm)  |  ai_post_cache (FK: post_id -> posts)",
        ha="center", va="center", fontsize=7.6, fontweight="bold", color="#5b21b6",
    )

    fig.savefig(os.path.join(OUT_DIR, "fig_physical.png"), bbox_inches="tight", pad_inches=0.2)
    plt.close(fig)


def draw_datastore(ax, x, y, w, h, code, name):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="square,pad=0", facecolor="#f8fafc", edgecolor="#334155", linewidth=1.5))
    ax.plot([x + 4.2, x + 4.2], [y, y + h], color="#334155", lw=1.4)
    ax.text(x + 2.1, y + h / 2, code, ha="center", va="center", fontsize=8.5, fontweight="bold", color="#0f172a")
    ax.text(x + 4.2 + (w - 4.2) / 2, y + h / 2, name, ha="center", va="center", fontsize=8.5, fontweight="bold", color="#0f172a")


def gen_dfd0():
    fig, ax = setup_canvas((12.5, 8.0), "SƠ ĐỒ LUỒNG DỮ LIỆU MỨC 0 (DFD LEVEL 0)")

    procs = [
        (20, 72, "1.0\nXác thực &\nQuản lý\nNgười dùng", "#0284c7"),
        (80, 72, "2.0\nĐăng, Duyệt\nBài viết &\nHỏi đáp Q&A", "#0284c7"),
        (20, 26, "3.0\nChia sẻ &\nXem trước\nTài liệu", "#0d9488"),
        (80, 26, "4.0\nThống kê,\nExcel &\nTrợ lý AI", "#7c3aed"),
    ]
    for px, py, plbl, pcol in procs:
        ax.add_patch(Circle((px, py), 10.5, facecolor="#e0f2fe" if pcol != "#0d9488" else "#ccfbf1", edgecolor=pcol, linewidth=2.0))
        ax.text(px, py, plbl, ha="center", va="center", fontsize=8.5, fontweight="bold", color="#0f172a")

    draw_datastore(ax, 40, 68, 20, 8, "D1", "users")
    draw_datastore(ax, 40, 46, 20, 8, "D2", "posts / comments")
    draw_datastore(ax, 40, 22, 20, 8, "D3", "documents")
    draw_datastore(ax, 40, 6, 20, 8, "D4", "ai_knowledge_base")

    draw_rel(ax, 30.5, 72, 40, 72, "Lưu / Xác thực", "#0284c7", (0, 2.5))
    draw_rel(ax, 69.5, 68, 60, 52, "Bài viết / Duyệt", "#0284c7", (3, 2))
    draw_rel(ax, 30.5, 26, 40, 26, "Upload / Tải", "#0d9488", (0, 2.5))
    draw_rel(ax, 60, 48, 72, 33, "Số liệu", "#7c3aed", (2, 2))
    draw_rel(ax, 60, 26, 69.5, 26, "Thống kê", "#7c3aed", (0, 2.5))
    draw_rel(ax, 69.5, 20, 60, 10, "Tra cứu / Cache", "#7c3aed", (3, -2))
    draw_rel(ax, 50, 68, 50, 54, "author_id", "#334155", (0, 0))
    draw_rel(ax, 50, 46, 50, 30, "category_id", "#334155", (0, 0))

    fig.savefig(os.path.join(OUT_DIR, "fig_dfd0.png"), bbox_inches="tight", pad_inches=0.2)
    plt.close(fig)


if __name__ == "__main__":
    gen_physical()
    gen_dfd0()
    print("Generated fig_physical.png and fig_dfd0.png")
