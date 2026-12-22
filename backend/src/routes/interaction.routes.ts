import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middlewares/auth.middleware';
import { stripHtmlTags } from '../utils/sanitize';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Interactions
 *   description: Vote, Bookmark, Report vi phạm và Thông báo
 */

// Upvote / Downvote (nếu bấm lại cùng giá trị sẽ hủy vote)
router.post('/votes', authenticate, async (req: AuthRequest, res: Response, next) => {
  try {
    const { targetId, targetType, value } = z
      .object({
        targetId: z.string().uuid(),
        targetType: z.enum(['POST', 'COMMENT']),
        value: z.union([z.literal(1), z.literal(-1)]),
      })
      .parse(req.body);

    const key = {
      userId: req.user!.userId,
      targetId,
      targetType,
    };

    const existing = await prisma.vote.findUnique({
      where: { userId_targetId_targetType: key },
    });

    const voteScoreToRep = (v: number) => (v === 1 ? 2 : v === -1 ? -1 : 0);

    let currentVote = 0;
    if (existing && existing.value === value) {
      await prisma.vote.delete({ where: { userId_targetId_targetType: key } });
      currentVote = 0;
    } else if (existing) {
      await prisma.vote.update({
        where: { userId_targetId_targetType: key },
        data: { value },
      });
      currentVote = value;
    } else {
      await prisma.vote.create({ data: { ...key, value } });
      currentVote = value;
    }

    // Cập nhật điểm uy tín cho tác giả (+2 khi Upvote, -1 khi Downvote; không tự cộng khi tự vote)
    const oldRep = voteScoreToRep(existing?.value || 0);
    const newRep = voteScoreToRep(currentVote);
    const repDelta = newRep - oldRep;

    if (repDelta !== 0) {
      let targetAuthorId: string | null = null;
      if (targetType === 'POST') {
        const p = await prisma.post.findUnique({
          where: { id: targetId },
          select: { authorId: true },
        });
        targetAuthorId = p?.authorId || null;
      } else {
        const c = await prisma.comment.findUnique({
          where: { id: targetId },
          select: { userId: true },
        });
        targetAuthorId = c?.userId || null;
      }

      if (targetAuthorId && targetAuthorId !== req.user!.userId) {
        await prisma.user.update({
          where: { id: targetAuthorId },
          data: { reputation: { increment: repDelta } },
        });
      }
    }

    const agg = await prisma.vote.aggregate({
      where: { targetId, targetType },
      _sum: { value: true },
    });

    res.json({
      success: true,
      data: { userVote: currentVote, voteScore: agg._sum.value || 0 },
    });
  } catch (err) {
    next(err);
  }
});

// Toggle Bookmark
router.post(
  '/bookmarks/:postId',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const postId = String(req.params.postId);
      const key = { userId: req.user!.userId, postId };
      const existing = await prisma.bookmark.findUnique({
        where: { userId_postId: key },
      });

      if (existing) {
        await prisma.bookmark.delete({ where: { userId_postId: key } });
        res.json({ success: true, data: { isBookmarked: false } });
      } else {
        await prisma.bookmark.create({ data: key });
        res.json({ success: true, data: { isBookmarked: true } });
      }
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/bookmarks',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const bookmarks = await prisma.bookmark.findMany({
        where: { userId: req.user!.userId },
        orderBy: { createdAt: 'desc' },
        include: {
          post: {
            include: {
              author: { select: { id: true, fullName: true, avatarUrl: true } },
              category: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      });
      res.json({ success: true, data: bookmarks.map((b) => b.post) });
    } catch (err) {
      next(err);
    }
  }
);

// Báo cáo vi phạm
router.post(
  '/reports',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const data = z
        .object({
          targetId: z.string().uuid(),
          targetType: z.enum(['POST', 'COMMENT', 'DOCUMENT']),
          reason: z
            .string()
            .trim()
            .transform(stripHtmlTags)
            .refine((v) => v.length >= 5 && v.length <= 1000, 'Lý do báo cáo từ 5 đến 1000 ký tự'),
        })
        .parse(req.body);

      const report = await prisma.report.create({
        data: { ...data, reporterId: req.user!.userId },
      });
      res.status(201).json({ success: true, data: report });
    } catch (err) {
      next(err);
    }
  }
);

// Thông báo của người dùng hiện tại
router.get(
  '/notifications',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const notifications = await prisma.notification.findMany({
        where: { userId: req.user!.userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      });
      res.json({ success: true, data: notifications });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/notifications/read-all',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      await prisma.notification.updateMany({
        where: { userId: req.user!.userId, isRead: false },
        data: { isRead: true },
      });
      res.json({ success: true, message: 'Đã đánh dấu đã đọc tất cả' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
