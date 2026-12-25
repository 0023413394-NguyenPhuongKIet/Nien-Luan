import { Router, Response } from 'express';
import { ContentStatus, ReportStatus, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import ExcelJS from 'exceljs';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import {
  authenticate,
  authorize,
  AuthRequest,
} from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/error.middleware';
import { uploadExcel } from '../middlewares/upload.middleware';
import { FULL_NAME_REGEX, stripHtmlTags } from '../utils/sanitize';

const router = Router();

// Tất cả route admin yêu cầu đăng nhập & quyền ADMIN hoặc LECTURER
router.use(authenticate, authorize('ADMIN', 'LECTURER'));

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Quản trị hệ thống, duyệt nội dung và quản lý tài khoản
 */

// 1. Thống kê tổng quan
router.get('/stats', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalPosts,
      totalQuestions,
      resolvedQuestions,
      totalDocuments,
      pendingDocuments,
      pendingReports,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.post.count(),
      prisma.post.count({ where: { type: 'QUESTION' } }),
      prisma.post.count({
        where: { type: 'QUESTION', acceptedCommentId: { not: null } },
      }),
      prisma.document.count(),
      prisma.document.count({ where: { status: 'PENDING' } }),
      prisma.report.count({ where: { status: 'PENDING' } }),
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalPosts,
        totalQuestions,
        resolvedQuestions,
        totalDocuments,
        pendingDocuments,
        pendingReports,
      },
    });
  } catch (err) {
    next(err);
  }
});

// 2. Quản lý tài khoản (chỉ ADMIN)
router.get('/users', authorize('ADMIN'), async (req, res, next) => {
  try {
    const search = (req.query.search as string)?.trim();
    const role = req.query.role as UserRole | undefined;

    const users = await prisma.user.findMany({
      where: {
        ...(role && { role }),
        ...(search && {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { memberCode: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        memberCode: true,
        reputation: true,
        isActive: true,
        createdAt: true,
        _count: { select: { posts: true, documents: true, comments: true } },
      },
    });

    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/users/:id',
  authorize('ADMIN'),
  async (req: AuthRequest, res: Response, next) => {
    try {
      const id = String(req.params.id);
      const body = z
        .object({
          role: z.nativeEnum(UserRole).optional(),
          isActive: z.boolean().optional(),
        })
        .parse(req.body);

      if (id === req.user!.userId) {
        if (body.isActive === false) {
          throw new AppError('Không thể tự khóa tài khoản của chính mình', 400);
        }
        if (body.role && body.role !== 'ADMIN') {
          throw new AppError('Không thể tự hạ quyền Admin của chính mình', 400);
        }
      }

      const updated = await prisma.user.update({
        where: { id },
        data: body,
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          isActive: true,
        },
      });

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// 3. Quản lý tất cả bài viết & Q&A
router.get('/posts', async (req, res, next) => {
  try {
    const search = (req.query.search as string)?.trim();
    const status = req.query.status as ContentStatus | undefined;

    const posts = await prisma.post.findMany({
      where: {
        ...(status && { status }),
        ...(search && {
          title: { contains: search, mode: 'insensitive' },
        }),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        author: { select: { id: true, fullName: true, email: true, role: true } },
        category: { select: { id: true, name: true } },
        _count: { select: { comments: true } },
      },
    });

    res.json({ success: true, data: posts });
  } catch (err) {
    next(err);
  }
});

// 4. Quản lý tất cả tài liệu (bao gồm tài liệu PENDING chờ duyệt)
router.get('/documents', async (req, res, next) => {
  try {
    const status = req.query.status as ContentStatus | undefined;
    const docs = await prisma.document.findMany({
      where: { ...(status && { status }) },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        uploader: { select: { id: true, fullName: true, role: true } },
        category: { select: { id: true, name: true } },
      },
    });

    res.json({
      success: true,
      data: docs.map((d) => ({ ...d, fileSizeBytes: Number(d.fileSizeBytes) })),
    });
  } catch (err) {
    next(err);
  }
});

// 5. Quản lý báo cáo vi phạm
router.get('/reports', async (_req, res, next) => {
  try {
    const reports = await prisma.report.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        reporter: { select: { id: true, fullName: true, email: true } },
      },
    });

    const postIds = reports
      .filter((r) => r.targetType === 'POST')
      .map((r) => r.targetId);
    const commentIds = reports
      .filter((r) => r.targetType === 'COMMENT')
      .map((r) => r.targetId);
    const docIds = reports
      .filter((r) => r.targetType === 'DOCUMENT')
      .map((r) => r.targetId);

    const [posts, comments, docs] = await Promise.all([
      postIds.length
        ? prisma.post.findMany({
            where: { id: { in: postIds } },
            select: { id: true, title: true, slug: true },
          })
        : Promise.resolve([]),
      commentIds.length
        ? prisma.comment.findMany({
            where: { id: { in: commentIds } },
            select: {
              id: true,
              post: { select: { title: true, slug: true } },
            },
          })
        : Promise.resolve([]),
      docIds.length
        ? prisma.document.findMany({
            where: { id: { in: docIds } },
            select: { id: true, title: true },
          })
        : Promise.resolve([]),
    ]);

    const postMap = new Map(posts.map((p) => [p.id, p]));
    const commentMap = new Map(comments.map((c) => [c.id, c]));
    const docMap = new Map(docs.map((d) => [d.id, d]));

    const enriched = reports.map((r) => {
      let target: { title: string; url: string } | null = null;
      if (r.targetType === 'POST') {
        const p = postMap.get(r.targetId);
        if (p) target = { title: p.title, url: `/posts/${p.slug}` };
      } else if (r.targetType === 'COMMENT') {
        const c = commentMap.get(r.targetId);
        if (c?.post) {
          target = {
            title: `Bình luận trong: ${c.post.title}`,
            url: `/posts/${c.post.slug}`,
          };
        }
      } else if (r.targetType === 'DOCUMENT') {
        const d = docMap.get(r.targetId);
        if (d) target = { title: `Tài liệu: ${d.title}`, url: '/documents' };
      }
      return { ...r, target };
    });

    res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/reports/:id',
  async (req: AuthRequest, res: Response, next) => {
    try {
      const id = String(req.params.id);
      const { status } = z
        .object({ status: z.nativeEnum(ReportStatus) })
        .parse(req.body);

      const updated = await prisma.report.update({
        where: { id },
        data: {
          status,
          resolvedBy: req.user!.userId,
          resolvedAt: new Date(),
        },
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// ==========================================================
// 6. THỐNG KÊ DỮ LIỆU THẬT TỪ POSTGRESQL
// ==========================================================
router.get('/analytics', async (_req, res, next) => {
  try {
    const [categories, postsByMonthRaw, docsByMonthRaw, topTagsRaw, topUsers] =
      await Promise.all([
        prisma.category.findMany({
          orderBy: { id: 'asc' },
          include: {
            posts: { select: { type: true, viewCount: true } },
            documents: { select: { downloadCount: true } },
          },
        }),
        prisma.$queryRaw<
          Array<{ month: string; blogs: bigint; questions: bigint }>
        >`
          SELECT
            TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month,
            COUNT(*) FILTER (WHERE type = 'BLOG') AS blogs,
            COUNT(*) FILTER (WHERE type = 'QUESTION') AS questions
          FROM posts
          GROUP BY DATE_TRUNC('month', created_at)
          ORDER BY DATE_TRUNC('month', created_at) ASC
        `,
        prisma.$queryRaw<Array<{ month: string; documents: bigint }>>`
          SELECT
            TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month,
            COUNT(*) AS documents
          FROM documents
          GROUP BY DATE_TRUNC('month', created_at)
          ORDER BY DATE_TRUNC('month', created_at) ASC
        `,
        prisma.tag.findMany({
          include: { _count: { select: { postTags: true } } },
          orderBy: { postTags: { _count: 'desc' } },
          take: 8,
        }),
        prisma.user.findMany({
          orderBy: { reputation: 'desc' },
          take: 5,
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            reputation: true,
            _count: { select: { posts: true, documents: true, comments: true } },
          },
        }),
      ]);

    const byCategory = categories.map((c) => ({
      name: c.name,
      blogs: c.posts.filter((p) => p.type === 'BLOG').length,
      questions: c.posts.filter((p) => p.type === 'QUESTION').length,
      documents: c.documents.length,
      views: c.posts.reduce((sum, p) => sum + p.viewCount, 0),
      downloads: c.documents.reduce((sum, d) => sum + d.downloadCount, 0),
    }));

    // Gộp dữ liệu theo tháng từ cả posts và documents
    const monthMap = new Map<
      string,
      { month: string; blogs: number; questions: number; documents: number }
    >();
    for (const row of postsByMonthRaw) {
      monthMap.set(row.month, {
        month: row.month,
        blogs: Number(row.blogs),
        questions: Number(row.questions),
        documents: 0,
      });
    }
    for (const row of docsByMonthRaw) {
      const existing = monthMap.get(row.month) || {
        month: row.month,
        blogs: 0,
        questions: 0,
        documents: 0,
      };
      existing.documents = Number(row.documents);
      monthMap.set(row.month, existing);
    }

    const byMonth = Array.from(monthMap.values()).sort((a, b) =>
      a.month.localeCompare(b.month)
    );

    const topTags = topTagsRaw
      .filter((t) => t._count.postTags > 0)
      .map((t) => ({ name: `#${t.name}`, count: t._count.postTags }));

    res.json({
      success: true,
      data: {
        byCategory,
        byMonth,
        topTags,
        topContributors: topUsers,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ==========================================================
// 7. IMPORT / EXPORT EXCEL (.xlsx)
// ==========================================================

// Tải file Excel mẫu để import tài khoản
router.get('/excel/users-template', authorize('ADMIN'), async (_req, res, next) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('DanhSachTaiKhoan');

    sheet.columns = [
      { header: 'HoTen', key: 'fullName', width: 28 },
      { header: 'Email', key: 'email', width: 32 },
      { header: 'MaSo', key: 'memberCode', width: 16 },
      { header: 'VaiTro', key: 'role', width: 14 },
      { header: 'MatKhau', key: 'password', width: 16 },
    ];

    sheet.getRow(1).font = { bold: true };
    sheet.addRow({
      fullName: 'Nguyễn Văn An',
      email: 'nvan@student.edu.vn',
      memberCode: 'B2101001',
      role: 'STUDENT',
      password: '123456',
    });
    sheet.addRow({
      fullName: 'ThS. Lê Thị Bình',
      email: 'ltbinh@lecturer.edu.vn',
      memberCode: 'GV002',
      role: 'LECTURER',
      password: '123456',
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="mau-import-tai-khoan.xlsx"'
    );
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

// Import hàng loạt tài khoản từ file Excel (.xlsx)
router.post(
  '/excel/import-users',
  authorize('ADMIN'),
  uploadExcel.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError('Vui lòng chọn file Excel (.xlsx)', 400);
      }

      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(req.file.buffer as unknown as ArrayBuffer);
      const sheet = workbook.worksheets[0];
      if (!sheet) {
        throw new AppError('File Excel không có dữ liệu', 400);
      }

      const errors: Array<{ row: number; email: string; reason: string }> = [];
      let successCount = 0;
      let totalRows = 0;

      const getCellText = (val: ExcelJS.CellValue): string => {
        if (val === null || val === undefined) return '';
        if (typeof val === 'object' && 'text' in val) {
          return String((val as { text: unknown }).text || '').trim();
        }
        return String(val).trim();
      };

      for (let rowNum = 2; rowNum <= sheet.rowCount; rowNum++) {
        const row = sheet.getRow(rowNum);
        const rawName = getCellText(row.getCell(1).value);
        const rawEmail = getCellText(row.getCell(2).value).toLowerCase();
        const rawCode = getCellText(row.getCell(3).value);
        const rawRole = (getCellText(row.getCell(4).value) || 'STUDENT').toUpperCase();
        const rawPass = getCellText(row.getCell(5).value) || '123456';

        // Bỏ qua dòng hoàn toàn trống
        if (!rawName && !rawEmail && !rawCode) continue;
        totalRows++;

        const cleanName = stripHtmlTags(rawName);
        if (cleanName.length < 2 || !FULL_NAME_REGEX.test(cleanName)) {
          errors.push({
            row: rowNum,
            email: rawEmail || '(trống)',
            reason: 'Họ tên không hợp lệ (chỉ chứa chữ cái và khoảng trắng)',
          });
          continue;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
          errors.push({
            row: rowNum,
            email: rawEmail || '(trống)',
            reason: 'Email không hợp lệ',
          });
          continue;
        }

        if (rawRole !== 'STUDENT' && rawRole !== 'LECTURER') {
          errors.push({
            row: rowNum,
            email: rawEmail,
            reason: 'Vai trò chỉ nhận STUDENT hoặc LECTURER',
          });
          continue;
        }

        if (rawPass.length < 6) {
          errors.push({
            row: rowNum,
            email: rawEmail,
            reason: 'Mật khẩu tối thiểu 6 ký tự',
          });
          continue;
        }

        const existingEmail = await prisma.user.findUnique({
          where: { email: rawEmail },
        });
        if (existingEmail) {
          errors.push({
            row: rowNum,
            email: rawEmail,
            reason: 'Email đã tồn tại trong hệ thống',
          });
          continue;
        }

        if (rawCode) {
          const existingCode = await prisma.user.findUnique({
            where: { memberCode: rawCode },
          });
          if (existingCode) {
            errors.push({
              row: rowNum,
              email: rawEmail,
              reason: `Mã số ${rawCode} đã tồn tại`,
            });
            continue;
          }
        }

        const passwordHash = await bcrypt.hash(rawPass, 10);
        await prisma.user.create({
          data: {
            fullName: cleanName,
            email: rawEmail,
            memberCode: rawCode || null,
            role: rawRole as UserRole,
            passwordHash,
          },
        });
        successCount++;
      }

      res.json({
        success: true,
        data: {
          totalRows,
          successCount,
          errorCount: errors.length,
          errors,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Export danh sách thành viên ra Excel
router.get('/excel/export-users', authorize('ADMIN'), async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { posts: true, documents: true } } },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('ThanhVien');
    sheet.columns = [
      { header: 'Họ và tên', key: 'fullName', width: 26 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Mã SV/GV', key: 'memberCode', width: 15 },
      { header: 'Vai trò', key: 'role', width: 14 },
      { header: 'Uy tín', key: 'reputation', width: 12 },
      { header: 'Số bài viết', key: 'posts', width: 14 },
      { header: 'Số tài liệu', key: 'docs', width: 14 },
      { header: 'Trạng thái', key: 'status', width: 14 },
      { header: 'Ngày tham gia', key: 'createdAt', width: 18 },
    ];
    sheet.getRow(1).font = { bold: true };

    users.forEach((u) => {
      sheet.addRow({
        fullName: u.fullName,
        email: u.email,
        memberCode: u.memberCode || '',
        role: u.role,
        reputation: u.reputation,
        posts: u._count.posts,
        docs: u._count.documents,
        status: u.isActive ? 'Hoạt động' : 'Đã khóa',
        createdAt: u.createdAt.toLocaleDateString('vi-VN'),
      });
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="danh-sach-thanh-vien.xlsx"'
    );
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

// Export báo cáo thống kê hoạt động ra Excel
router.get('/excel/export-report', async (req, res, next) => {
  try {
    const fromStr = req.query.from as string | undefined;
    const toStr = req.query.to as string | undefined;

    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (fromStr) dateFilter.gte = new Date(fromStr);
    if (toStr) {
      const toDate = new Date(toStr);
      toDate.setHours(23, 59, 59, 999);
      dateFilter.lte = toDate;
    }

    const whereDate =
      dateFilter.gte || dateFilter.lte ? { createdAt: dateFilter } : {};

    const [categories, posts] = await Promise.all([
      prisma.category.findMany({
        orderBy: { id: 'asc' },
        include: {
          posts: {
            where: whereDate,
            select: { type: true, viewCount: true },
          },
          documents: {
            where: whereDate,
            select: { downloadCount: true },
          },
        },
      }),
      prisma.post.findMany({
        where: whereDate,
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { fullName: true } },
          category: { select: { name: true } },
        },
      }),
    ]);

    const workbook = new ExcelJS.Workbook();

    // Sheet 1: Thống kê theo chuyên mục
    const s1 = workbook.addWorksheet('ThongKeChuyenMuc');
    s1.columns = [
      { header: 'Chuyên mục', key: 'name', width: 32 },
      { header: 'Bài viết Blog', key: 'blogs', width: 16 },
      { header: 'Câu hỏi Q&A', key: 'questions', width: 16 },
      { header: 'Tổng lượt xem', key: 'views', width: 16 },
      { header: 'Số tài liệu', key: 'docs', width: 15 },
      { header: 'Tổng lượt tải', key: 'downloads', width: 16 },
    ];
    s1.getRow(1).font = { bold: true };
    categories.forEach((c) => {
      s1.addRow({
        name: c.name,
        blogs: c.posts.filter((p) => p.type === 'BLOG').length,
        questions: c.posts.filter((p) => p.type === 'QUESTION').length,
        views: c.posts.reduce((s, p) => s + p.viewCount, 0),
        docs: c.documents.length,
        downloads: c.documents.reduce((s, d) => s + d.downloadCount, 0),
      });
    });

    // Sheet 2: Chi tiết bài viết
    const s2 = workbook.addWorksheet('ChiTietBaiViet');
    s2.columns = [
      { header: 'Tiêu đề', key: 'title', width: 42 },
      { header: 'Loại', key: 'type', width: 12 },
      { header: 'Chuyên mục', key: 'category', width: 26 },
      { header: 'Tác giả', key: 'author', width: 24 },
      { header: 'Trạng thái', key: 'status', width: 14 },
      { header: 'Lượt xem', key: 'views', width: 12 },
      { header: 'Ngày tạo', key: 'createdAt', width: 16 },
    ];
    s2.getRow(1).font = { bold: true };
    posts.forEach((p) => {
      s2.addRow({
        title: p.title,
        type: p.type,
        category: p.category?.name || 'Khác',
        author: p.author.fullName,
        status: p.status,
        views: p.viewCount,
        createdAt: p.createdAt.toLocaleDateString('vi-VN'),
      });
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="bao-cao-thong-ke-it-hub.xlsx"'
    );
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

export default router;
