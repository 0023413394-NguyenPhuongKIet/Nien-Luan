import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/error.middleware';
import { sanitizeMarkdownContent } from '../utils/sanitize';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Comments
 *   description: Bình luận và trả lời câu hỏi
 */

router.post(
  '/',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const data = z
        .object({
          postId: z.string().uuid(),
          content: z
            .string()
            .trim()
            .transform(sanitizeMarkdownContent)
            .refine((v) => v.length >= 2, 'Nội dung bình luận tối thiểu 2 ký tự')
            .refine((v) => v.length <= 3000, 'Nội dung bình luận tối đa 3.000 ký tự'),
          parentId: z.string().uuid().optional(),
        })
        .parse(req.body);

      const post = await prisma.post.findUnique({ where: { id: data.postId } });
      if (!post) throw new AppError('Bài viết không tồn tại', 404);

      const comment = await prisma.comment.create({
        data: {
          content: data.content,
          postId: data.postId,
          userId: req.user!.userId,
          parentId: data.parentId,
        },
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
      });

      // Tạo thông báo cho tác giả bài viết
      if (post.authorId !== req.user!.userId) {
        await prisma.notification.create({
          data: {
            userId: post.authorId,
            message: `Có bình luận mới trong bài "${post.title}"`,
            link: `/posts/${post.slug}`,
          },
        });
      }

      res.status(201).json({ success: true, data: comment });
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
      const comment = await prisma.comment.findUnique({ where: { id } });
      if (!comment) throw new AppError('Không tìm thấy bình luận', 404);

      if (comment.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
        throw new AppError('Bạn không có quyền xóa bình luận này', 403);
      }

      await prisma.comment.delete({ where: { id } });
      res.json({ success: true, message: 'Đã xóa bình luận' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
