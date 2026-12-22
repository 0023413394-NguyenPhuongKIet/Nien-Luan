import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { toSlug } from '../utils/slug';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Categories & Tags
 *   description: Quản lý chuyên mục và thẻ công nghệ
 */

/**
 * @swagger
 * /categories:
 *   get:
 *     summary: Lấy danh sách chuyên mục
 *     tags: [Categories & Tags]
 *     responses:
 *       200:
 *         description: Danh sách chuyên mục
 */
router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { posts: true, documents: true } } },
    });
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/categories',
  authenticate,
  authorize('ADMIN', 'LECTURER'),
  async (req, res, next) => {
    try {
      const { name, description } = z
        .object({
          name: z.string().min(2).max(100),
          description: z.string().optional(),
        })
        .parse(req.body);

      const category = await prisma.category.create({
        data: { name, slug: toSlug(name), description },
      });
      res.status(201).json({ success: true, data: category });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /tags:
 *   get:
 *     summary: Lấy danh sách tags
 *     tags: [Categories & Tags]
 *     responses:
 *       200:
 *         description: Danh sách tags
 */
router.get('/tags', async (_req, res, next) => {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { postTags: true } } },
    });
    res.json({ success: true, data: tags });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/tags',
  authenticate,
  authorize('ADMIN', 'LECTURER'),
  async (req, res, next) => {
    try {
      const { name } = z
        .object({ name: z.string().min(1).max(60) })
        .parse(req.body);
      const tag = await prisma.tag.create({
        data: { name, slug: toSlug(name) },
      });
      res.status(201).json({ success: true, data: tag });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
