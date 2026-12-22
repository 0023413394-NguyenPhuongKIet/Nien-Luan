import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/error.middleware';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt';
import { FULL_NAME_REGEX, stripHtmlTags } from '../utils/sanitize';

const router = Router();

const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Họ tên tối thiểu 2 ký tự')
    .max(120, 'Họ tên tối đa 120 ký tự')
    .regex(
      FULL_NAME_REGEX,
      'Họ tên chỉ được chứa chữ cái và khoảng trắng, không chứa số hoặc ký tự đặc biệt'
    )
    .transform(stripHtmlTags),
  email: z.string().trim().toLowerCase().email('Email không hợp lệ (phải có @)'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự').max(100),
  memberCode: z
    .string()
    .trim()
    .max(30)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Mã sinh viên chỉ gồm chữ, số, dấu - hoặc _')
    .optional(),
});

const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Xác thực & Hồ sơ người dùng
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Đăng ký tài khoản Sinh viên mới
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, email, password]
 *             properties:
 *               fullName: { type: string }
 *               email: { type: string }
 *               password: { type: string }
 *               memberCode: { type: string }
 *     responses:
 *       201:
 *         description: Đăng ký thành công
 */
router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existing) {
      throw new AppError('Email này đã được sử dụng', 409);
    }

    if (data.memberCode) {
      const codeExists = await prisma.user.findUnique({
        where: { memberCode: data.memberCode },
      });
      if (codeExists) {
        throw new AppError('Mã sinh viên/giảng viên đã tồn tại', 409);
      }
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        fullName: data.fullName,
        email: data.email,
        passwordHash,
        memberCode: data.memberCode,
        role: 'STUDENT',
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        memberCode: true,
        reputation: true,
        createdAt: true,
      },
    });

    const payload = { userId: user.id, email: user.email, role: user.role };
    res.status(201).json({
      success: true,
      data: {
        user,
        accessToken: signAccessToken(payload),
        refreshToken: signRefreshToken(payload),
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Đăng nhập lấy JWT token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Đăng nhập thành công
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        _count: { select: { posts: true, documents: true, comments: true } },
      },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AppError('Email hoặc mật khẩu không chính xác', 401);
    }

    if (!user.isActive) {
      throw new AppError('Tài khoản của bạn đã bị khóa', 403);
    }

    const payload = { userId: user.id, email: user.email, role: user.role };
    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          memberCode: user.memberCode,
          avatarUrl: user.avatarUrl,
          bio: user.bio,
          reputation: user.reputation,
          _count: user._count,
        },
        accessToken: signAccessToken(payload),
        refreshToken: signRefreshToken(payload),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = z
      .object({ refreshToken: z.string().min(1) })
      .parse(req.body);

    const decoded = verifyRefreshToken(refreshToken);
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user || !user.isActive) {
      throw new AppError('Tài khoản không hợp lệ', 401);
    }

    const payload = { userId: user.id, email: user.email, role: user.role };
    res.json({
      success: true,
      data: {
        accessToken: signAccessToken(payload),
        refreshToken: signRefreshToken(payload),
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Lấy thông tin cá nhân hiện tại
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Thành công
 */
router.get(
  '/me',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          memberCode: true,
          avatarUrl: true,
          bio: true,
          reputation: true,
          createdAt: true,
          _count: {
            select: { posts: true, documents: true, comments: true },
          },
        },
      });
      if (!user) throw new AppError('Không tìm thấy người dùng', 404);
      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/profile',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const data = z
        .object({
          fullName: z
            .string()
            .trim()
            .min(2, 'Họ tên tối thiểu 2 ký tự')
            .max(120)
            .regex(
              FULL_NAME_REGEX,
              'Họ tên chỉ được chứa chữ cái và khoảng trắng, không chứa số'
            )
            .transform(stripHtmlTags)
            .optional(),
          bio: z.string().trim().max(500).transform(stripHtmlTags).optional(),
          avatarUrl: z.string().url().optional().or(z.literal('')),
        })
        .parse(req.body);

      const updated = await prisma.user.update({
        where: { id: req.user!.userId },
        data,
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          avatarUrl: true,
          bio: true,
        },
      });

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/my-posts',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const posts = await prisma.post.findMany({
        where: { authorId: req.user!.userId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          slug: true,
          type: true,
          status: true,
          viewCount: true,
          createdAt: true,
          category: { select: { id: true, name: true } },
          _count: { select: { comments: true } },
        },
      });
      res.json({ success: true, data: posts });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
