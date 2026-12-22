import os
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

OUT_DIR = r"d:\NienLuan\docs\images"
os.makedirs(OUT_DIR, exist_ok=True)
plt.rcParams["font.family"] = "DejaVu Sans"


def draw_box(ax, x, y, w, h, text, body_color="#f0f9ff", border_color="#0369a1", text_color="#0c4a6e", fontsize=8.6):
    box = FancyBboxPatch(
        (x, y), w, h,
        boxstyle="round,pad=0.3,rounding_size=1.2",
        facecolor=body_color, edgecolor=border_color, linewidth=1.6, zorder=3,
    )
    ax.add_patch(box)
    ax.text(
        x + w / 2, y + h / 2, text,
        ha="center", va="center", fontsize=fontsize, fontweight="bold",
        color=text_color, linespacing=1.4, zorder=4,
    )


def draw_arrow(ax, x1, y1, x2, y2, label="", color="#0369a1"):
    ax.annotate(
        "", xy=(x2, y2), xytext=(x1, y1),
        arrowprops=dict(arrowstyle="-|>", color=color, lw=1.6, shrinkA=1, shrinkB=1),
        zorder=2,
    )
    if label:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        ax.text(
            mx, my, label,
            ha="center", va="center", fontsize=7.8, fontweight="bold", color=color,
            bbox=dict(boxstyle="round,pad=0.25", facecolor="white", edgecolor=color, lw=0.9),
            zorder=5,
        )


def gen_ai_flow():
    fig, ax = plt.subplots(figsize=(13.5, 8.2), dpi=240)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")
    fig.patch.set_facecolor("white")

    ax.text(
        50, 95.5,
        "SƠ ĐỒ LUỒNG XỬ LÝ TRỢ LÝ AI 3 TẦNG & SMART CACHE",
        ha="center", va="center", fontsize=14, fontweight="bold", color="#075985",
    )

    # Cột giữa mở rộng (x=31..65, w=34) -> dư chỗ cho mọi dòng chữ, không tràn viền
    draw_box(
        ax, 31, 80, 34, 9,
        "Người dùng gửi câu hỏi tại /ai-assistant",
        body_color="#e0f2fe", border_color="#0284c7", text_color="#0c4a6e", fontsize=9.0,
    )
    draw_box(
        ax, 31, 61, 34, 11.5,
        "Tầng 1: Bộ lọc Blacklist ngoài lề\n(Ăn uống, thời tiết, bóng đá, xổ số...)",
        body_color="#fffbeb", border_color="#d97706", text_color="#78350f", fontsize=8.6,
    )
    draw_box(
        ax, 31, 41, 34, 12,
        "Tầng 2: Tra cứu Kho 500+ câu trên PostgreSQL\n(Chỉ mục GIN + hàm similarity pg_trgm)",
        body_color="#f0fdfa", border_color="#0d9488", text_color="#134e4a", fontsize=8.4,
    )
    draw_box(
        ax, 31, 19, 34, 12.5,
        "Tầng 3: Gọi Google Gemini API\n(Giới hạn maxOutputTokens & dự phòng model)",
        body_color="#ede9fe", border_color="#7c3aed", text_color="#4c1d95", fontsize=8.3,
    )

    # Cột phải (x=74..97, w=23) — cách cột giữa 9 đơn vị đủ rộng cho nhãn mũi tên
    draw_box(
        ax, 74, 61, 23, 11.5,
        "Từ chối lịch sự 1 dòng\n(0 token)",
        body_color="#fee2e2", border_color="#dc2626", text_color="#7f1d1d", fontsize=8.6,
    )
    draw_box(
        ax, 74, 41, 23, 12,
        "Trả lời ngay từ DB\nTăng hit_count (0 token)",
        body_color="#dcfce7", border_color="#16a34a", text_color="#14532d", fontsize=8.6,
    )
    draw_box(
        ax, 74, 19, 23, 12.5,
        "Kiến thức CNTT mới:\nLưu vào DB + Trả lời",
        body_color="#bae6fd", border_color="#0369a1", text_color="#0c4a6e", fontsize=8.6,
    )

    # Cột trái (x=2..22, w=20) — cách cột giữa 9 đơn vị đủ rộng cho nhãn "Ngoài lề"
    draw_box(
        ax, 2, 19, 20, 12.5,
        "AI phân loại ngoài CNTT:\nTừ chối lịch sự 1 dòng",
        body_color="#fee2e2", border_color="#dc2626", text_color="#7f1d1d", fontsize=8.3,
    )

    # Mũi tên dọc giữa các tầng
    draw_arrow(ax, 48, 80, 48, 72.5, "", "#0284c7")
    draw_arrow(ax, 48, 61, 48, 53, "Hợp lệ", "#0284c7")
    draw_arrow(ax, 48, 41, 48, 31.5, "Chưa có", "#7c3aed")

    # Mũi tên ngang sang phải / trái
    draw_arrow(ax, 65, 66.8, 74, 66.8, "Khớp", "#dc2626")
    draw_arrow(ax, 65, 47.0, 74, 47.0, "Tìm thấy", "#16a34a")
    draw_arrow(ax, 65, 25.2, 74, 25.2, "CNTT", "#0369a1")
    draw_arrow(ax, 31, 25.2, 22, 25.2, "Ngoài lề", "#dc2626")

    fig.savefig(os.path.join(OUT_DIR, "fig5_ai_flow.png"), bbox_inches="tight", pad_inches=0.25)
    plt.close(fig)
    print("Regenerated clean fig5_ai_flow.png!")


if __name__ == "__main__":
    gen_ai_flow()
