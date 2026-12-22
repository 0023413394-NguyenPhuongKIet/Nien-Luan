# Phần 1: Phân tích nghiệp vụ & Thiết kế hệ thống

## 1. Kiến trúc & Công nghệ lựa chọn
- **Frontend:** ReactJS + TypeScript + Tailwind CSS
- **Backend:** Node.js (Express / NestJS + TypeScript), RESTful API, JWT (Access + Refresh Token), Swagger
- **Database:** PostgreSQL 16
- **Triển khai & Công cụ:** Docker, Docker Compose, pgAdmin, Git/GitHub

---

## 2. Ma trận phân quyền (RBAC)

| Chức năng | Khách (Guest) | Sinh viên (STUDENT) | Giảng viên (LECTURER) | Quản trị viên (ADMIN) |
| :--- | :---: | :---: | :---: | :---: |
| Xem bài viết, Q&A, Tìm kiếm | ✅ | ✅ | ✅ | ✅ |
| Tải tài liệu công khai | ✅ (hoặc giới hạn) | ✅ | ✅ | ✅ |
| Đăng bài Blog / Đặt câu hỏi Q&A | ❌ | ✅ | ✅ | ✅ |
| Upload tài liệu học tập | ❌ | ✅ (Chờ duyệt) | ✅ (Tự động duyệt) | ✅ |
| Bình luận, Upvote, Bookmark, Report | ❌ | ✅ | ✅ | ✅ |
| Đánh dấu *Best Answer* (cho câu hỏi) | ❌ | ✅ (Chủ câu hỏi) | ✅ | ✅ |
| Duyệt bài viết / tài liệu, Ghim bài | ❌ | ❌ | ✅ | ✅ |
| Xử lý báo cáo vi phạm | ❌ | ❌ | ✅ | ✅ |
| Quản lý người dùng & Phân quyền | ❌ | ❌ | ❌ | ✅ |
| Thống kê & Export báo cáo Excel | ❌ | ❌ | ✅ (Theo chuyên mục) | ✅ (Toàn hệ thống) |
| Import tài khoản / danh mục từ Excel | ❌ | ❌ | ❌ | ✅ |

---

## 3. Sơ đồ quan hệ thực thể (ERD)

```mermaid
erDiagram
    USERS ||--o{ POSTS : "writes"
    USERS ||--o{ DOCUMENTS : "uploads"
    USERS ||--o{ COMMENTS : "comments"
    USERS ||--o{ VOTES : "casts"
    USERS ||--o{ BOOKMARKS : "saves"
    USERS ||--o{ REPORTS : "submits"
    USERS ||--o{ NOTIFICATIONS : "receives"

    CATEGORIES ||--o{ POSTS : "categorizes"
    CATEGORIES ||--o{ DOCUMENTS : "categorizes"

    POSTS ||--o{ POST_TAGS : "has"
    TAGS ||--o{ POST_TAGS : "tagged_in"
    POSTS ||--o{ COMMENTS : "contains"
    POSTS ||--o{ BOOKMARKS : "bookmarked_in"
    COMMENTS ||--o{ COMMENTS : "replies_to"
```

---

## 4. Cấu trúc thư mục dự án

```text
d:\NienLuan\
├── backend/            # Node.js + TypeScript REST API (Phần 2)
├── frontend/           # ReactJS + TypeScript + Tailwind CSS (Phần 3)
├── database/
│   └── init.sql        # PostgreSQL Schema & Seed dữ liệu danh mục/tags
├── docs/
│   └── 01-system-design.md
├── docker-compose.yml  # Chạy PostgreSQL + pgAdmin
├── .env.example        # Biến môi trường mẫu
└── .gitignore
```
