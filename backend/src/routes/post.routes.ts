import { Router, Response } from 'express';
import { Prisma, PostType, ContentStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import {
  authenticate,
  authorize,
  optionalAuth,
  AuthRequest,
} from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/error.middleware';
import { uploadPostImages } from '../middlewares/upload.middleware';
import { toSlug, uniqueSlug } from '../utils/slug';
import { sanitizeMarkdownContent, stripHtmlTags } from '../utils/sanitize';

const router = Router();

const createPostSchema = z.object({
  title: z
    .string()
    .trim()
    .transform(stripHtmlTags)
    .refine((v) => v.length >= 5, 'Tiêu đề tối thiểu 5 ký tự (không tính thẻ HTML/khoảng trắng)')
    .refine((v) => v.length <= 255, 'Tiêu đề tối đa 255 ký tự'),
  content: z
    .string()
    .trim()
    .transform(sanitizeMarkdownContent)
    .refine((v) => v.length >= 10, 'Nội dung tối thiểu 10 ký tự')
    .refine((v) => v.length <= 50000, 'Nội dung tối đa 50.000 ký tự'),
  type: z.enum(['BLOG', 'QUESTION']).default('BLOG'),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('PUBLISHED'),
  categoryId: z.number().int().positive().optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(5).optional(),
  images: z.array(z.string()).max(10).optional(),
});

/**
 * @swagger
 * tags:
 *   name: Posts & Q&A
 *   description: Quản lý bài viết chia sẻ kiến thức và hỏi đáp
 */

/**
 * @swagger
 * /posts:
 *   get:
 *     summary: Lấy danh sách bài viết / câu hỏi (tìm kiếm & lọc)
 *     tags: [Posts & Q&A]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [BLOG, QUESTION] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: categoryId
 *         schema: { type: integer }
 *       - in: query
 *         name: tag
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200:
 *         description: Thành công
 */
router.get('/', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const search = (req.query.search as string)?.trim();
    const type = req.query.type as PostType | undefined;
    const categoryId = req.query.categoryId
      ? Number(req.query.categoryId)
      : undefined;
    const tagSlug = (req.query.tag as string)?.trim();
    const unanswered = req.query.unanswered === 'true';
    const sort = (req.query.sort as string) || 'latest';

    const where: Prisma.PostWhereInput = {
      status: 'PUBLISHED',
      ...(type && { type }),
      ...(categoryId && { categoryId }),
      ...(unanswered && { type: 'QUESTION', acceptedCommentId: null }),
      ...(tagSlug && {
        postTags: { some: { tag: { slug: tagSlug } } },
      }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { content: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const orderBy: Prisma.PostOrderByWithRelationInput[] =
      sort === 'popular'
        ? [{ isPinned: 'desc' }, { viewCount: 'desc' }, { createdAt: 'desc' }]
        : [{ isPinned: 'desc' }, { createdAt: 'desc' }];

    const [total, posts] = await Promise.all([
      prisma.post.count({ where }),
      prisma.post.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          author: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
              role: true,
              reputation: true,
            },
          },
          category: { select: { id: true, name: true, slug: true } },
          postTags: { include: { tag: true } },
          _count: { select: { comments: true, bookmarks: true } },
        },
      }),
    ]);

    const postIds = posts.map((p) => p.id);
    const voteSums = await prisma.vote.groupBy({
      by: ['targetId'],
      where: { targetType: 'POST', targetId: { in: postIds } },
      _sum: { value: true },
    });
    const voteMap = new Map(
      voteSums.map((v) => [v.targetId, v._sum.value || 0])
    );

    const items = posts.map((p) => ({
      ...p,
      tags: p.postTags.map((pt) => pt.tag),
      postTags: undefined,
      voteScore: voteMap.get(p.id) || 0,
    }));

    res.json({
      success: true,
      data: {
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:idOrSlug', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const idOrSlug = String(req.params.idOrSlug);
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        idOrSlug
      );

    const post = await prisma.post.findFirst({
      where: isUuid ? { id: idOrSlug } : { slug: idOrSlug },
      include: {
        author: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            role: true,
            reputation: true,
            bio: true,
          },
        },
        category: true,
        postTags: { include: { tag: true } },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                role: true,
                reputation: true,
              },
            },
          },
        },
      },
    });

    if (!post) {
      throw new AppError('Không tìm thấy bài viết', 404);
    }

    if (post.status !== 'PUBLISHED') {
      const isPrivileged =
        req.user?.role === 'ADMIN' || req.user?.role === 'LECTURER';
      if (post.authorId !== req.user?.userId && !isPrivileged) {
        throw new AppError('Bài viết đang chờ duyệt hoặc không khả dụng', 403);
      }
    }

    // Tăng lượt xem
    await prisma.post.update({
      where: { id: post.id },
      data: { viewCount: { increment: 1 } },
    });

    const voteAgg = await prisma.vote.aggregate({
      where: { targetType: 'POST', targetId: post.id },
      _sum: { value: true },
    });

    let userVote = 0;
    let isBookmarked = false;
    if (req.user) {
      const [v, b] = await Promise.all([
        prisma.vote.findUnique({
          where: {
            userId_targetId_targetType: {
              userId: req.user.userId,
              targetId: post.id,
              targetType: 'POST',
            },
          },
        }),
        prisma.bookmark.findUnique({
          where: {
            userId_postId: { userId: req.user.userId, postId: post.id },
          },
        }),
      ]);
      userVote = v?.value || 0;
      isBookmarked = Boolean(b);
    }

    res.json({
      success: true,
      data: {
        ...post,
        tags: post.postTags.map((pt) => pt.tag),
        postTags: undefined,
        voteScore: voteAgg._sum.value || 0,
        userVote,
        isBookmarked,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Upload nhiều ảnh cho bài viết (tối đa 10 ảnh)
router.post(
  '/upload-images',
  authenticate,
  uploadPostImages.array('images', 10),
  (req: AuthRequest, res: Response) => {
    const files = (req.files as Express.Multer.File[]) || [];
    const urls = files.map((f) => `/uploads/images/${f.filename}`);
    res.status(201).json({ success: true, data: { urls } });
  }
);

/**
 * @swagger
 * /posts:
 *   post:
 *     summary: Tạo bài viết mới hoặc đặt câu hỏi Q&A
 *     tags: [Posts & Q&A]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Tạo thành công
 */
router.post(
  '/',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const data = createPostSchema.parse(req.body);
      const slug = uniqueSlug(data.title);

      // Chỉ Admin đăng bài được xuất bản ngay; các vai trò khác phải chờ Admin duyệt
      const finalStatus: ContentStatus =
        data.status === 'DRAFT'
          ? 'DRAFT'
          : req.user!.role === 'ADMIN'
          ? 'PUBLISHED'
          : 'PENDING';

      const post = await prisma.$transaction(async (tx) => {
        const created = await tx.post.create({
          data: {
            title: data.title,
            slug,
            content: data.content,
            type: data.type,
            status: finalStatus,
            categoryId: data.categoryId,
            images: data.images || [],
            authorId: req.user!.userId,
          },
        });

        if (data.tags && data.tags.length > 0) {
          for (const rawTag of data.tags) {
            const tagSlug = toSlug(rawTag);
            if (!tagSlug) continue;
            const tag = await tx.tag.upsert({
              where: { slug: tagSlug },
              update: {},
              create: { name: rawTag.trim(), slug: tagSlug },
            });
            await tx.postTag.create({
              data: { postId: created.id, tagId: tag.id },
            });
          }
        }

        return created;
      });

      res.status(201).json({ success: true, data: post });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.post.findUnique({ where: { id } });
      if (!existing) throw new AppError('Không tìm thấy bài viết', 404);

      const isPrivileged =
        req.user!.role === 'ADMIN' || req.user!.role === 'LECTURER';
      if (existing.authorId !== req.user!.userId && !isPrivileged) {
        throw new AppError('Bạn không có quyền chỉnh sửa bài viết này', 403);
      }

      const data = createPostSchema.partial().parse(req.body);
      const updated = await prisma.$transaction(async (tx) => {
        const post = await tx.post.update({
          where: { id },
          data: {
            title: data.title,
            content: data.content,
            type: data.type,
            categoryId: data.categoryId,
            images: data.images,
          },
        });

        if (data.tags !== undefined) {
          await tx.postTag.deleteMany({ where: { postId: id } });
          for (const rawTag of data.tags) {
            const tagSlug = toSlug(rawTag);
            if (!tagSlug) continue;
            const tag = await tx.tag.upsert({
              where: { slug: tagSlug },
              update: {},
              create: { name: rawTag.trim(), slug: tagSlug },
            });
            await tx.postTag.create({
              data: { postId: id, tagId: tag.id },
            });
          }
        }

        return post;
      });

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.post.findUnique({ where: { id } });
      if (!existing) throw new AppError('Không tìm thấy bài viết', 404);

      if (existing.authorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        throw new AppError('Bạn không có quyền xóa bài viết này', 403);
      }

      await prisma.post.delete({ where: { id } });
      res.json({ success: true, message: 'Đã xóa bài viết' });
    } catch (err) {
      next(err);
    }
  }
);

// Đánh dấu câu trả lời hay nhất (Best Answer) cho câu hỏi Q&A
router.patch(
  '/:id/accept-answer',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const id = String(req.params.id);
      const { commentId } = z
        .object({ commentId: z.string().uuid() })
        .parse(req.body);

      const post = await prisma.post.findUnique({ where: { id } });
      if (!post) throw new AppError('Không tìm thấy câu hỏi', 404);
      if (post.type !== 'QUESTION') {
        throw new AppError('Chỉ câu hỏi Q&A mới có thể chọn Best Answer', 400);
      }

      const isPrivileged =
        req.user!.role === 'ADMIN' || req.user!.role === 'LECTURER';
      if (post.authorId !== req.user!.userId && !isPrivileged) {
        throw new AppError('Chỉ tác giả câu hỏi hoặc Giảng viên được chọn', 403);
      }

      const comment = await prisma.comment.findFirst({
        where: { id: commentId, postId: post.id },
      });
      if (!comment) throw new AppError('Không tìm thấy câu trả lời hợp lệ', 404);

      const updated = await prisma.post.update({
        where: { id: post.id },
        data: { acceptedCommentId: commentId },
      });

      // Cộng điểm uy tín cho tác giả câu trả lời hay nhất
      if (comment.userId !== post.authorId) {
        await prisma.user.update({
          where: { id: comment.userId },
          data: { reputation: { increment: 15 } },
        });
      }

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// Duyệt / Từ chối / Ghim bài viết (Lecturer & Admin)
router.patch(
  '/:id/moderate',
  authenticate,
  authorize('ADMIN', 'LECTURER'),
  async (req: AuthRequest, res: Response, next) => {
    try {
      const id = String(req.params.id);
      const body = z
        .object({
          status: z.nativeEnum(ContentStatus).optional(),
          isPinned: z.boolean().optional(),
          rejectReason: z.string().optional(),
        })
        .parse(req.body);

      const prev = await prisma.post.findUnique({ where: { id } });
      if (!prev) throw new AppError('Không tìm thấy bài viết', 404);

      const updated = await prisma.post.update({
        where: { id },
        data: body,
      });

      // Cộng +5 điểm uy tín khi bài viết từ PENDING được duyệt PUBLISHED
      if (prev.status !== 'PUBLISHED' && body.status === 'PUBLISHED') {
        await prisma.user.update({
          where: { id: prev.authorId },
          data: { reputation: { increment: 5 } },
        });
      }

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
