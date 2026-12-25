import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function monthsAgo(n: number): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  return d;
}

async function main() {
  const passwordHash = await bcrypt.hash('123456', 10);

  // 1. Tài khoản mẫu (Admin, Giảng viên, Sinh viên)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@itforum.edu.vn' },
    update: {},
    create: {
      fullName: 'Quản trị viên Hệ thống',
      email: 'admin@itforum.edu.vn',
      passwordHash,
      role: 'ADMIN',
      memberCode: 'ADMIN01',
      reputation: 150,
    },
  });

  const lecturer = await prisma.user.upsert({
    where: { email: 'giangvien@itforum.edu.vn' },
    update: {},
    create: {
      fullName: 'TS. Nguyễn Văn Giảng',
      email: 'giangvien@itforum.edu.vn',
      passwordHash,
      role: 'LECTURER',
      memberCode: 'GV001',
      bio: 'Giảng viên bộ môn Công nghệ phần mềm & Cơ sở dữ liệu',
      reputation: 280,
    },
  });

  const lecturer2 = await prisma.user.upsert({
    where: { email: 'lethimai@itforum.edu.vn' },
    update: {},
    create: {
      fullName: 'ThS. Lê Thị Mai',
      email: 'lethimai@itforum.edu.vn',
      passwordHash,
      role: 'LECTURER',
      memberCode: 'GV002',
      bio: 'Giảng viên Trí tuệ nhân tạo & Khoa học dữ liệu',
      reputation: 195,
    },
  });

  const student = await prisma.user.upsert({
    where: { email: 'sinhvien@itforum.edu.vn' },
    update: {},
    create: {
      fullName: 'Trần Minh Sinh',
      email: 'sinhvien@itforum.edu.vn',
      passwordHash,
      role: 'STUDENT',
      memberCode: 'B2100001',
      bio: 'Sinh viên năm 3 ngành CNTT',
      reputation: 75,
    },
  });

  const student2 = await prisma.user.upsert({
    where: { email: 'phamhoanganh@itforum.edu.vn' },
    update: {},
    create: {
      fullName: 'Phạm Hoàng Anh',
      email: 'phamhoanganh@itforum.edu.vn',
      passwordHash,
      role: 'STUDENT',
      memberCode: 'B2100045',
      bio: 'Đam mê An toàn thông tin & Backend',
      reputation: 60,
    },
  });

  // 2. Đảm bảo danh sách chuyên mục & tags mẫu luôn tồn tại
  const defaultCategories = [
    {
      name: 'Lập trình Web & Mobile',
      slug: 'lap-trinh-web-mobile',
      description: 'Frontend, Backend, React, Node.js, Flutter, REST API',
    },
    {
      name: 'Cơ sở dữ liệu & Hệ thống',
      slug: 'co-so-du-lieu-he-thong',
      description: 'PostgreSQL, SQL Server, Docker, Linux, DevOps',
    },
    {
      name: 'Trí tuệ nhân tạo & Dữ liệu',
      slug: 'tri-tue-nhan-tao-du-lieu',
      description: 'Machine Learning, Deep Learning, Data Science, Python',
    },
    {
      name: 'An toàn thông tin & Mạng',
      slug: 'an-toan-thong-tin-mang',
      description: 'Mạng máy tính, Bảo mật web, Pentest, Cryptography',
    },
    {
      name: 'Đồ án & Kinh nghiệm học tập',
      slug: 'do-an-kinh-nghiem',
      description: 'Chia sẻ kinh nghiệm làm niên luận, thực tập, phỏng vấn IT',
    },
  ];

  for (const cat of defaultCategories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }

  const defaultTags = [
    { name: 'ReactJS', slug: 'reactjs' },
    { name: 'TypeScript', slug: 'typescript' },
    { name: 'NodeJS', slug: 'nodejs' },
    { name: 'PostgreSQL', slug: 'postgresql' },
    { name: 'Docker', slug: 'docker' },
    { name: 'Python', slug: 'python' },
    { name: 'Java', slug: 'java' },
    { name: 'Git', slug: 'git' },
    { name: 'Algorithm', slug: 'algorithm' },
    { name: 'Interview', slug: 'interview' },
  ];

  for (const t of defaultTags) {
    await prisma.tag.upsert({
      where: { slug: t.slug },
      update: {},
      create: t,
    });
  }

  const categories = await prisma.category.findMany();
  const catMap = new Map(categories.map((c) => [c.slug, c.id]));

  const tags = await prisma.tag.findMany();
  const tagMap = new Map(tags.map((t) => [t.slug, t.id]));

  // 3. Dữ liệu bài viết mẫu ngắn gọn trải đều các chuyên mục & các tháng
  const samplePosts = [
    {
      slug: 'lo-trinh-hoc-backend-nodejs-postgresql',
      title: 'Lộ trình học Backend với Node.js, TypeScript và PostgreSQL',
      type: 'BLOG' as const,
      authorId: lecturer.id,
      categoryId: catMap.get('lap-trinh-web-mobile'),
      isPinned: true,
      viewCount: 142,
      createdAt: monthsAgo(3),
      tagSlugs: ['nodejs', 'typescript', 'postgresql'],
      content:
        '## 1. Nền tảng cần có\n- Nắm vững JavaScript/TypeScript\n- Hiểu giao thức HTTP, RESTful API và Prisma ORM với PostgreSQL.',
    },
    {
      slug: 'react-hooks-hay-dung-trong-do-an-web',
      title: 'Tổng hợp React Hooks hay dùng khi làm đồ án Web',
      type: 'BLOG' as const,
      authorId: student.id,
      categoryId: catMap.get('lap-trinh-web-mobile'),
      viewCount: 89,
      createdAt: monthsAgo(2),
      tagSlugs: ['reactjs', 'typescript'],
      content:
        'Chia sẻ ngắn gọn cách sử dụng `useState`, `useEffect` và `useContext` để quản lý trạng thái đăng nhập trong React.',
    },
    {
      slug: 'lam-sao-toi-uu-truy-van-index-trong-postgresql',
      title: 'Làm sao tối ưu truy vấn tìm kiếm gần đúng (LIKE) trong PostgreSQL?',
      type: 'QUESTION' as const,
      authorId: student.id,
      categoryId: catMap.get('co-so-du-lieu-he-thong'),
      viewCount: 115,
      createdAt: monthsAgo(2),
      tagSlugs: ['postgresql', 'algorithm'],
      content:
        'Khi bảng `posts` lớn, dùng `ILIKE` bị chậm. Mình nên dùng loại Index nào trong PostgreSQL để tối ưu?',
    },
    {
      slug: 'docker-compose-cho-sinh-vien-moi-bat-dau',
      title: 'Cách dùng Docker Compose chạy PostgreSQL nhanh cho người mới',
      type: 'BLOG' as const,
      authorId: lecturer.id,
      categoryId: catMap.get('co-so-du-lieu-he-thong'),
      viewCount: 96,
      createdAt: monthsAgo(1),
      tagSlugs: ['docker', 'postgresql'],
      content:
        'Chỉ với 1 file `docker-compose.yml`, cả nhóm có thể đồng bộ môi trường Database giống hệt nhau.',
    },
    {
      slug: 'phan-biet-supervised-va-unsupervised-learning',
      title: 'Phân biệt nhanh Supervised và Unsupervised Learning bằng Python',
      type: 'BLOG' as const,
      authorId: lecturer2.id,
      categoryId: catMap.get('tri-tue-nhan-tao-du-lieu'),
      viewCount: 130,
      createdAt: monthsAgo(1),
      tagSlugs: ['python', 'algorithm'],
      content:
        'Tóm tắt trực quan sự khác nhau giữa học có giám sát và không giám sát kèm ví dụ Scikit-learn.',
    },
    {
      slug: 'chon-thu-vien-nao-cho-bai-toan-phan-loai-van-ban',
      title: 'Nên chọn Scikit-learn hay PyTorch cho bài toán phân loại văn bản tiếng Việt?',
      type: 'QUESTION' as const,
      authorId: student2.id,
      categoryId: catMap.get('tri-tue-nhan-tao-du-lieu'),
      viewCount: 64,
      createdAt: monthsAgo(0),
      tagSlugs: ['python'],
      content:
        'Dữ liệu của nhóm mình khoảng 5.000 câu, nên dùng TF-IDF + Logistic Regression hay PhoBERT?',
    },
    {
      slug: 'phong-chong-xss-va-sql-injection-trong-web-app',
      title: '3 nguyên tắc phòng chống XSS và SQL Injection khi viết Web API',
      type: 'BLOG' as const,
      authorId: student2.id,
      categoryId: catMap.get('an-toan-thong-tin-mang'),
      viewCount: 108,
      createdAt: monthsAgo(1),
      tagSlugs: ['nodejs', 'typescript'],
      content:
        'Luôn dùng Parameterized Queries (hoặc ORM như Prisma), sanitize HTML đầu vào và đặt HTTP security headers với Helmet.',
    },
    {
      slug: 'kinh-nghiem-bao-ve-nien-luan-va-phong-van-thuc-tap',
      title: 'Kinh nghiệm chuẩn bị slide bảo vệ Niên luận và phỏng vấn thực tập IT',
      type: 'BLOG' as const,
      authorId: lecturer.id,
      categoryId: catMap.get('do-an-kinh-nghiem'),
      viewCount: 175,
      createdAt: monthsAgo(0),
      tagSlugs: ['interview', 'git'],
      content:
        'Tập trung trình bày bài toán thực tế, kiến trúc hệ thống, demo trực tiếp các luồng chính và cách xử lý bảo mật.',
    },
    {
      slug: 'cach-viet-readme-chuyen-nghiep-tren-github',
      title: 'Hỏi cách trình bày file README.md chuyên nghiệp cho đồ án GitHub?',
      type: 'QUESTION' as const,
      authorId: student.id,
      categoryId: catMap.get('do-an-kinh-nghiem'),
      viewCount: 52,
      createdAt: monthsAgo(0),
      tagSlugs: ['git', 'interview'],
      content:
        'Mọi người thường đưa những mục nào vào README.md để giảng viên và nhà tuyển dụng dễ xem nhất?',
    },
  ];

  for (const item of samplePosts) {
    const post = await prisma.post.upsert({
      where: { slug: item.slug },
      update: {
        categoryId: item.categoryId,
      },
      create: {
        title: item.title,
        slug: item.slug,
        content: item.content,
        type: item.type,
        status: 'PUBLISHED',
        authorId: item.authorId,
        categoryId: item.categoryId,
        viewCount: item.viewCount,
        isPinned: Boolean(item.isPinned),
        createdAt: item.createdAt,
      },
    });

    for (const ts of item.tagSlugs) {
      const tid = tagMap.get(ts);
      if (tid) {
        await prisma.postTag.upsert({
          where: { postId_tagId: { postId: post.id, tagId: tid } },
          update: {},
          create: { postId: post.id, tagId: tid },
        });
      }
    }
  }

  // 4. Dữ liệu tài liệu mẫu cho các chuyên mục (chỉ seed nếu chưa có)
  const docCount = await prisma.document.count();
  if (docCount === 0) {
    await prisma.document.createMany({
      data: [
        {
          title: 'Slide Lập trình Web với React & TypeScript',
          description: 'Tài liệu tổng hợp kiến thức nền tảng React.',
          fileUrl: '/uploads/documents/sample-react.pdf',
          fileName: 'react-typescript-slide.pdf',
          fileType: 'pdf',
          fileSizeBytes: BigInt(1450000),
          downloadCount: 38,
          status: 'PUBLISHED',
          uploaderId: lecturer.id,
          categoryId: catMap.get('lap-trinh-web-mobile'),
          createdAt: monthsAgo(2),
        },
        {
          title: 'Giáo trình Cơ sở dữ liệu PostgreSQL nâng cao',
          description: 'Hướng dẫn Index, Transaction và tối ưu truy vấn.',
          fileUrl: '/uploads/documents/sample-postgres.pdf',
          fileName: 'postgresql-nang-cao.pdf',
          fileSizeBytes: BigInt(2100000),
          fileType: 'pdf',
          downloadCount: 54,
          status: 'PUBLISHED',
          uploaderId: lecturer.id,
          categoryId: catMap.get('co-so-du-lieu-he-thong'),
          createdAt: monthsAgo(1),
        },
        {
          title: 'Bộ đề cương ôn tập Trí tuệ nhân tạo',
          description: 'Tổng hợp câu hỏi lý thuyết và bài tập tìm kiếm heuristic.',
          fileUrl: '/uploads/documents/sample-ai.docx',
          fileName: 'de-cuong-ai.docx',
          fileType: 'docx',
          fileSizeBytes: BigInt(840000),
          downloadCount: 27,
          status: 'PUBLISHED',
          uploaderId: lecturer2.id,
          categoryId: catMap.get('tri-tue-nhan-tao-du-lieu'),
          createdAt: monthsAgo(1),
        },
        {
          title: 'Checklist Bảo mật Web OWASP Top 10',
          description: 'Tài liệu tham khảo kiểm thử an toàn ứng dụng web.',
          fileUrl: '/uploads/documents/sample-owasp.pdf',
          fileName: 'owasp-checklist.pdf',
          fileType: 'pdf',
          fileSizeBytes: BigInt(960000),
          downloadCount: 31,
          status: 'PUBLISHED',
          uploaderId: student2.id,
          categoryId: catMap.get('an-toan-thong-tin-mang'),
          createdAt: monthsAgo(0),
        },
      ],
    });
  }

  console.log('✅ Seed dữ liệu mẫu thành công:', {
    admin: admin.email,
    lecturers: [lecturer.email, lecturer2.email],
    students: [student.email, student2.email],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
