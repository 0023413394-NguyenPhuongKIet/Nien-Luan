import os
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

OUT_DIR = r"d:\NienLuan\docs\images"
os.makedirs(OUT_DIR, exist_ok=True)
plt.rcParams["font.family"] = "DejaVu Sans"


def draw_table(ax, x, y, w, h, title, lines, header_color="#0284c7", body_color="#f0f9ff", border_color="#0369a1"):
    box = FancyBboxPatch(
        (x, y), w, h,
        boxstyle="round,pad=0.2,rounding_size=0.9",
        facecolor=body_color, edgecolor=border_color, linewidth=1.4, zorder=3,
    )
    ax.add_patch(box)
    hh = 4.2
    hdr = FancyBboxPatch(
        (x, y + h - hh), w, hh,
        boxstyle="round,pad=0.2,rounding_size=0.7",
        facecolor=header_color, edgecolor=border_color, linewidth=1.1, zorder=4,
    )
    ax.add_patch(hdr)
    ax.text(
        x + w / 2, y + h - hh / 2, title,
        ha="center", va="center", fontsize=8.3, fontweight="bold", color="white", zorder=5,
    )
    ax.text(
        x + 0.9, y + h - hh - 1.0, "\n".join(lines),
        ha="left", va="top", fontsize=6.7, color="#0f172a", linespacing=1.42, zorder=5,
    )


def orth_arrow(ax, points, color="#334155", lw=1.2, dashed=False, label="", lpos=None, card_src="", card_dst=""):
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    ls = "--" if dashed else "-"
    if len(points) > 2:
        ax.plot(xs[:-1], ys[:-1], color=color, lw=lw, linestyle=ls, zorder=2)
    ax.annotate(
        "",
        xy=points[-1],
        xytext=points[-2],
        arrowprops=dict(arrowstyle="-|>", color=color, lw=lw, linestyle=ls, shrinkA=0, shrinkB=0),
        zorder=2,
    )
    if label and lpos:
        ax.text(
            lpos[0], lpos[1], label,
            ha="center", va="center", fontsize=6.3, fontweight="bold", color=color,
            bbox=dict(boxstyle="round,pad=0.18", facecolor="white", edgecolor=color, lw=0.7),
            zorder=6,
        )
    if card_src:
        sx, sy = points[0]
        dx = 1.4 if points[1][0] >= sx else -1.4
        dy = 1.2 if points[1][1] >= sy else -1.2
        ax.text(sx + dx, sy + dy, card_src, ha="center", va="center", fontsize=6.0, fontweight="bold", color="#334155", zorder=6)
    if card_dst:
        ex, ey = points[-1]
        dx = -1.6 if ex >= points[-2][0] else 1.6
        dy = -1.2 if ey >= points[-2][1] else 1.2
        ax.text(ex + dx, ey + dy, card_dst, ha="center", va="center", fontsize=6.0, fontweight="bold", color="#334155", zorder=6)


def generate():
    fig, ax = plt.subplots(figsize=(15.5, 9.8), dpi=240)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")
    fig.patch.set_facecolor("white")

    ax.text(
        50, 96.5,
        "SƠ ĐỒ THIẾT KẾ QUAN HỆ LUẬN LÝ (LOGICAL SCHEMA – 13 BẢNG)",
        ha="center", va="center", fontsize=14, fontweight="bold", color="#075985",
    )
    ax.text(
        50, 93.2,
        "Chuẩn hóa 3NF | Ký hiệu: PK = Khóa chính, FK = Khóa ngoại, UQ = Duy nhất | Mũi tên nét đứt: Từ bảng cha (1) đến bảng con (N)",
        ha="center", va="center", fontsize=8.3, color="#475569",
    )

    # ===== CỘT 1 (Trái): CATEGORIES, TAGS, POST_TAGS, DOCUMENTS =====
    draw_table(
        ax, 2.5, 72.5, 20.5, 16.0, "CATEGORIES",
        [
            "• id (SERIAL, PK)",
            "• name (VARCHAR, UQ)",
            "• slug (VARCHAR, UQ)",
            "• description (TEXT)",
            "• created_at",
        ],
        header_color="#0284c7", body_color="#f0f9ff", border_color="#0369a1",
    )
    draw_table(
        ax, 2.5, 48.0, 20.5, 16.5, "DOCUMENTS",
        [
            "• id (UUID, PK)",
            "• title, file_url, file_name",
            "• file_type, file_size_bytes",
            "• download_count, status",
            "• uploader_id (FK → USERS)",
            "• category_id (FK → CATEGORIES)",
        ],
        header_color="#0d9488", body_color="#f0fdfa", border_color="#0f766e",
    )
    draw_table(
        ax, 2.5, 27.5, 20.5, 13.5, "POST_TAGS",
        [
            "• post_id (UUID, PK, FK → POSTS)",
            "• tag_id (INT, PK, FK → TAGS)",
        ],
        header_color="#0284c7", body_color="#e0f2fe", border_color="#0369a1",
    )
    draw_table(
        ax, 2.5, 6.5, 20.5, 14.0, "TAGS",
        [
            "• id (SERIAL, PK)",
            "• name (VARCHAR, UQ)",
            "• slug (VARCHAR, UQ)",
            "• created_at",
        ],
        header_color="#0284c7", body_color="#f0f9ff", border_color="#0369a1",
    )

    # ===== CỘT 2 (Giữa): USERS, POSTS, AI_POST_CACHE, AI_KNOWLEDGE_BASE =====
    draw_table(
        ax, 33.5, 67.5, 25.0, 21.0, "USERS",
        [
            "• id (UUID, PK)",
            "• full_name (VARCHAR)",
            "• email (VARCHAR, UQ)",
            "• password_hash (VARCHAR)",
            "• role (STUDENT | LECTURER | ADMIN)",
            "• member_code (VARCHAR, UQ)",
            "• avatar_url, bio, reputation",
            "• is_active, created_at, updated_at",
        ],
        header_color="#0369a1", body_color="#eff6ff", border_color="#1d4ed8",
    )
    draw_table(
        ax, 33.5, 31.5, 25.0, 29.0, "POSTS",
        [
            "• id (UUID, PK)",
            "• title, slug (UQ), content",
            "• type (BLOG | QUESTION)",
            "• status (DRAFT | PENDING |",
            "    PUBLISHED | REJECTED)",
            "• author_id (FK → USERS)",
            "• category_id (FK → CATEGORIES)",
            "• view_count, is_pinned",
            "• images (TEXT[])",
            "• accepted_comment_id (FK → COMMENTS)",
            "• reject_reason, created_at",
        ],
        header_color="#0c4a6e", body_color="#e0f2fe", border_color="#075985",
    )
    draw_table(
        ax, 33.5, 6.5, 25.0, 17.5, "AI_POST_CACHE",
        [
            "• post_id (UUID, PK, FK → POSTS)",
            "• task_type (SUMMARY | QUIZ, PK)",
            "• response_text (TEXT)",
            "• tokens_used (INT)",
            "• hit_count (INT)",
            "• created_at",
        ],
        header_color="#6d28d9", body_color="#f5f3ff", border_color="#7c3aed",
    )

    # ===== CỘT 3 (Phải): COMMENTS, BOOKMARKS, VOTES, REPORTS, NOTIFICATIONS, AI_KNOWLEDGE_BASE =====
    draw_table(
        ax, 70.5, 70.5, 26.5, 18.0, "COMMENTS",
        [
            "• id (UUID, PK)",
            "• content (TEXT)",
            "• post_id (FK → POSTS)",
            "• user_id (FK → USERS)",
            "• parent_id (FK → COMMENTS)",
            "• created_at, updated_at",
        ],
        header_color="#0284c7", body_color="#f0f9ff", border_color="#0369a1",
    )
    draw_table(
        ax, 70.5, 53.0, 26.5, 13.5, "BOOKMARKS",
        [
            "• user_id (UUID, PK, FK → USERS)",
            "• post_id (UUID, PK, FK → POSTS)",
            "• created_at",
        ],
        header_color="#b45309", body_color="#fffbeb", border_color="#d97706",
    )
    draw_table(
        ax, 70.5, 35.0, 26.5, 14.5, "VOTES",
        [
            "• user_id (UUID, PK, FK → USERS)",
            "• target_id (UUID, PK)",
            "• target_type (POST | COMMENT, PK)",
            "• value (SMALLINT: +1 | -1)",
            "• created_at",
        ],
        header_color="#b45309", body_color="#fffbeb", border_color="#d97706",
    )
    draw_table(
        ax, 70.5, 19.5, 26.5, 12.5, "NOTIFICATIONS",
        [
            "• id (UUID, PK)",
            "• user_id (FK → USERS)",
            "• message, link, is_read, created_at",
        ],
        header_color="#0f766e", body_color="#f0fdfa", border_color="#0d9488",
    )
    draw_table(
        ax, 70.5, 2.5, 26.5, 14.0, "REPORTS",
        [
            "• id (UUID, PK)",
            "• reporter_id (FK → USERS)",
            "• target_id, target_type, reason",
            "• status, resolved_by (FK → USERS)",
        ],
        header_color="#b91c1c", body_color="#fef2f2", border_color="#dc2626",
    )

    # Hộp nhỏ góc dưới trái ghi chú AI_KNOWLEDGE_BASE độc lập
    draw_table(
        ax, 2.5, 90.0 - 0, 0, 0, "", [],  # placeholder ignored
    ) if False else None

    # Đặt AI_KNOWLEDGE_BASE bên dưới POST_TAGS? Không đủ chỗ; đặt chú thích đẹp & chuẩn ở thanh đáy
    ax.patches  # keep clean
    # Actually place AI_KNOWLEDGE_BASE at bottom center-left cleanly? Let's put a compact note under AI_POST_CACHE
    # Or put a dedicated box directly at bottom-left-ish above margin? Let's adjust ylim slightly to fit cleanly:
    ax.set_ylim(-14, 99.5)
    draw_table(
        ax, 33.5, -12.0, 25.0, 15.0, "AI_KNOWLEDGE_BASE (Độc lập)",
        [
            "• id (UUID, PK)",
            "• category, question (GIN pg_trgm)",
            "• answer (TEXT)",
            "• source (SEED | AI_LEARNED)",
            "• tokens_used, hit_count",
        ],
        header_color="#5b21b6", body_color="#f5f3ff", border_color="#7c3aed",
    )
    # Small legend box on bottom left
    legend = FancyBboxPatch(
        (2.5, -10.5), 27.0, 12.0,
        boxstyle="round,pad=0.2,rounding_size=0.8",
        facecolor="#f8fafc", edgecolor="#94a3b8", linewidth=1.0, zorder=3,
    )
    ax.add_patch(legend)
    ax.text(
        4.0, -0.5, "CHÚ THÍCH QUAN HỆ CHÍNH:",
        ha="left", va="top", fontsize=7.1, fontweight="bold", color="#0f172a", zorder=5,
    )
    ax.text(
        4.0, -3.5,
        "• Màu xanh dương: Thực thể nội dung cốt lõi\n"
        "• Màu xanh ngọc: Tài liệu & Thông báo\n"
        "• Màu cam: Tương tác (Vote / Bookmark)\n"
        "• Màu tím: Kho tri thức & Cache AI\n"
        "• Màu đỏ: Kiểm duyệt báo cáo vi phạm",
        ha="left", va="top", fontsize=6.4, color="#334155", linespacing=1.42, zorder=5,
    )

    # ===== CÁC ĐƯỜNG LIÊN KẾT (Không chồng chéo, định tuyến vuông góc sạch) =====
    # 1. USERS -> POSTS (author_id)
    orth_arrow(ax, [(46.0, 67.5), (46.0, 60.5)], color="#1d4ed8", dashed=True, card_src="1", card_dst="N")

    # 2. CATEGORIES -> DOCUMENTS (category_id)
    orth_arrow(ax, [(12.75, 72.5), (12.75, 64.5)], color="#0d9488", dashed=True, card_src="1", card_dst="N")

    # 3. CATEGORIES -> POSTS (category_id) — đi qua khe giữa y=68 -> x=29 -> xuống y=56 -> vào POSTS
    orth_arrow(
        ax,
        [(23.0, 79.0), (28.5, 79.0), (28.5, 56.5), (33.5, 56.5)],
        color="#0284c7", dashed=True, label="category_id", lpos=(28.5, 67.0),
    )

    # 4. USERS -> DOCUMENTS (uploader_id) — đi sang trái qua y=70 -> xuống x=26 -> y=56.5 -> DOCUMENTS
    orth_arrow(
        ax,
        [(33.5, 70.0), (26.2, 70.0), (26.2, 56.5), (23.0, 56.5)],
        color="#0d9488", dashed=True,
    )

    # 5. TAGS -> POST_TAGS (tag_id)
    orth_arrow(ax, [(12.75, 20.5), (12.75, 27.5)], color="#0284c7", dashed=True, card_src="1", card_dst="N")

    # 6. POSTS -> POST_TAGS (post_id) — đi thẳng ngang từ cạnh trái POSTS sang POST_TAGS
    orth_arrow(
        ax,
        [(33.5, 36.0), (23.0, 36.0)],
        color="#0284c7", dashed=True, label="1 - N", lpos=(28.2, 36.0),
    )

    # 7. POSTS -> AI_POST_CACHE (post_id)
    orth_arrow(ax, [(46.0, 31.5), (46.0, 24.0)], color="#7c3aed", dashed=True, card_src="1", card_dst="N")

    # 8. POSTS -> COMMENTS (post_id)
    orth_arrow(
        ax,
        [(58.5, 55.0), (63.5, 55.0), (63.5, 77.5), (70.5, 77.5)],
        color="#0284c7", dashed=True, label="post_id", lpos=(63.5, 66.5),
    )

    # 9. COMMENTS tự tham chiếu (parent_id)
    orth_arrow(
        ax,
        [(97.0, 81.5), (99.2, 81.5), (99.2, 74.5), (97.0, 74.5)],
        color="#0369a1", dashed=True,
    )
    ax.text(99.2, 78.0, "parent", ha="center", va="center", rotation=90, fontsize=5.8, fontweight="bold", color="#0369a1",
            bbox=dict(boxstyle="round,pad=0.1", facecolor="white", edgecolor="#0369a1", lw=0.5), zorder=6)

    # 10. USERS -> COMMENTS (user_id)
    orth_arrow(
        ax,
        [(58.5, 83.0), (70.5, 83.0)],
        color="#1d4ed8", dashed=True, label="user_id", lpos=(64.5, 83.0),
    )

    # 11. POSTS -> BOOKMARKS (post_id)
    orth_arrow(
        ax,
        [(58.5, 49.0), (65.5, 49.0), (65.5, 59.5), (70.5, 59.5)],
        color="#d97706", dashed=True,
    )

    # 12. USERS -> BOOKMARKS & VOTES (đi qua khe phải x=67.5)
    orth_arrow(
        ax,
        [(58.5, 76.0), (67.5, 76.0), (67.5, 62.5), (70.5, 62.5)],
        color="#d97706", dashed=True,
    )
    orth_arrow(
        ax,
        [(67.5, 62.5), (67.5, 42.5), (70.5, 42.5)],
        color="#d97706", dashed=True,
    )

    # 13. USERS -> NOTIFICATIONS & REPORTS (đi vòng xuống dưới qua khe x=61.2)
    orth_arrow(
        ax,
        [(58.5, 72.0), (61.2, 72.0), (61.2, 25.5), (70.5, 25.5)],
        color="#0f766e", dashed=True,
    )
    orth_arrow(
        ax,
        [(61.2, 25.5), (61.2, 9.5), (70.5, 9.5)],
        color="#dc2626", dashed=True,
    )

    # 14. POSTS -> VOTES (đa hình target_id)
    orth_arrow(
        ax,
        [(58.5, 39.5), (70.5, 39.5)],
        color="#b45309", dashed=True, label="target_id", lpos=(64.5, 39.5),
    )

    # Box ghi chú nhỏ về AI_KNOWLEDGE_BASE ở góc dưới phải
    note_r = FancyBboxPatch(
        (61.5, -10.5), 35.5, 9.8,
        boxstyle="round,pad=0.2,rounding_size=0.8",
        facecolor="#f5f3ff", edgecolor="#7c3aed", linewidth=1.0, zorder=3,
    )
    ax.add_patch(note_r)
    ax.text(
        63.0, -2.5, "GHI CHÚ KỸ THUẬT:",
        ha="left", va="top", fontsize=7.0, fontweight="bold", color="#5b21b6", zorder=5,
    )
    ax.text(
        63.0, -5.2,
        "• VOTES & REPORTS dùng tham chiếu đa hình (target_id, target_type).\n"
        "• AI_KNOWLEDGE_BASE độc lập, tra cứu nhanh qua GIN index (pg_trgm).\n"
        "• POSTS.accepted_comment_id trỏ về COMMENTS(id) cho Best Answer.",
        ha="left", va="top", fontsize=6.2, color="#334155", linespacing=1.4, zorder=5,
    )

    fig.savefig(os.path.join(OUT_DIR, "fig3_logical.png"), bbox_inches="tight", pad_inches=0.2)
    plt.close(fig)
    print("Regenerated clean fig3_logical.png successfully!")


if __name__ == "__main__":
    generate()
