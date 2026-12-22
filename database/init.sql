-- ==========================================================
-- HỆ THỐNG CHIA SẺ KIẾN THỨC NGÀNH CNTT - POSTGRESQL SCHEMA
-- ==========================================================

-- Kích hoạt extension hỗ trợ UUID (nếu cần) và tìm kiếm gần đúng
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. ENUM TYPES
CREATE TYPE user_role AS ENUM ('STUDENT', 'LECTURER', 'ADMIN');
CREATE TYPE post_type AS ENUM ('BLOG', 'QUESTION');
CREATE TYPE content_status AS ENUM ('DRAFT', 'PENDING', 'PUBLISHED', 'REJECTED');
CREATE TYPE vote_target_type AS ENUM ('POST', 'COMMENT');
CREATE TYPE report_target_type AS ENUM ('POST', 'COMMENT', 'DOCUMENT');
CREATE TYPE report_status AS ENUM ('PENDING', 'RESOLVED', 'DISMISSED');

-- 2. USERS
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'STUDENT',
    member_code VARCHAR(30) UNIQUE, -- Mã sinh viên hoặc Mã giảng viên
    avatar_url TEXT,
    bio TEXT,
    reputation INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. CATEGORIES (Chuyên mục / Lĩnh vực CNTT)
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(120) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. TAGS (Thẻ công nghệ)
CREATE TABLE tags (
    id SERIAL PRIMARY KEY,
    name VARCHAR(60) UNIQUE NOT NULL,
    slug VARCHAR(80) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. POSTS (Bài viết Blog & Câu hỏi Q&A)
CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(280) UNIQUE NOT NULL,
    content TEXT NOT NULL,
    type post_type NOT NULL DEFAULT 'BLOG',
    status content_status NOT NULL DEFAULT 'PUBLISHED',
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    view_count INTEGER NOT NULL DEFAULT 0,
    is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
    images TEXT[] NOT NULL DEFAULT '{}',
    accepted_comment_id UUID NULL, -- Đánh dấu Best Answer cho Q&A
    reject_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. POST_TAGS (N-N giữa Posts và Tags)
CREATE TABLE post_tags (
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);

-- 7. COMMENTS (Bình luận & Câu trả lời đa cấp)
CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content TEXT NOT NULL,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Bổ sung khóa ngoại cho accepted_comment_id sau khi tạo bảng comments
ALTER TABLE posts
    ADD CONSTRAINT fk_posts_accepted_comment
    FOREIGN KEY (accepted_comment_id) REFERENCES comments(id) ON DELETE SET NULL;

-- 8. DOCUMENTS (Tài liệu học tập, Slide, Đề thi, Source tham khảo)
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    file_url TEXT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(50) NOT NULL, -- pdf, docx, pptx, zip
    file_size_bytes BIGINT NOT NULL,
    download_count INTEGER NOT NULL DEFAULT 0,
    status content_status NOT NULL DEFAULT 'PENDING',
    uploader_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    reject_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. VOTES (Upvote / Downvote cho Bài viết & Bình luận)
CREATE TABLE votes (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_id UUID NOT NULL,
    target_type vote_target_type NOT NULL,
    value SMALLINT NOT NULL CHECK (value IN (-1, 1)),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, target_id, target_type)
);

-- 10. BOOKMARKS (Lưu bài viết yêu thích)
CREATE TABLE bookmarks (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, post_id)
);

-- 11. REPORTS (Báo cáo vi phạm)
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_id UUID NOT NULL,
    target_type report_target_type NOT NULL,
    reason TEXT NOT NULL,
    status report_status NOT NULL DEFAULT 'PENDING',
    resolved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP WITH TIME ZONE
);

-- 12. NOTIFICATIONS (Thông báo)
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    link VARCHAR(255),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 13. AI_KNOWLEDGE_BASE (Kho 500+ câu hỏi CNTT & Cache câu trả lời AI)
CREATE TABLE ai_knowledge_base (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category VARCHAR(100) NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    source VARCHAR(30) NOT NULL DEFAULT 'SEED', -- SEED | AI_LEARNED
    tokens_used INTEGER NOT NULL DEFAULT 0,
    hit_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 14. AI_POST_CACHE (Cache tóm tắt & Quiz theo bài viết để không tốn lại token)
CREATE TABLE ai_post_cache (
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    task_type VARCHAR(20) NOT NULL, -- SUMMARY | QUIZ
    response_text TEXT NOT NULL,
    tokens_used INTEGER NOT NULL DEFAULT 0,
    hit_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (post_id, task_type)
);

-- ==========================================================
-- INDEXES TỐI ƯU TÌM KIẾM & TRUY VẤN
-- ==========================================================
CREATE INDEX idx_posts_author ON posts(author_id);
CREATE INDEX idx_posts_category ON posts(category_id);
CREATE INDEX idx_posts_type_status ON posts(type, status);
CREATE INDEX idx_posts_title_trgm ON posts USING GIN (title gin_trgm_ops);
CREATE INDEX idx_documents_category ON documents(category_id);
CREATE INDEX idx_comments_post ON comments(post_id);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read);
CREATE INDEX idx_ai_kb_question_trgm ON ai_knowledge_base USING GIN (question gin_trgm_ops);

-- ==========================================================
-- SEED DỮ LIỆU DANH MỤC & TAGS MẪU
-- ==========================================================
INSERT INTO categories (name, slug, description) VALUES
('Lập trình Web & Mobile', 'lap-trinh-web-mobile', 'Frontend, Backend, React, Node.js, Flutter, REST API'),
('Cơ sở dữ liệu & Hệ thống', 'co-so-du-lieu-he-thong', 'PostgreSQL, SQL Server, Docker, Linux, DevOps'),
('Trí tuệ nhân tạo & Dữ liệu', 'tri-tue-nhan-tao-du-lieu', 'Machine Learning, Deep Learning, Data Science, Python'),
('An toàn thông tin & Mạng', 'an-toan-thong-tin-mang', 'Mạng máy tính, Bảo mật web, Pentest, Cryptography'),
('Đồ án & Kinh nghiệm học tập', 'do-an-kinh-nghiem', 'Chia sẻ kinh nghiệm làm niên luận, thực tập, phỏng vấn IT')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO tags (name, slug) VALUES
('ReactJS', 'reactjs'),
('TypeScript', 'typescript'),
('NodeJS', 'nodejs'),
('PostgreSQL', 'postgresql'),
('Docker', 'docker'),
('Python', 'python'),
('Java', 'java'),
('Git', 'git'),
('Algorithm', 'algorithm'),
('Interview', 'interview')
ON CONFLICT (slug) DO NOTHING;
