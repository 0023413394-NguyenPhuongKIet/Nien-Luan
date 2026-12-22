import { Router, Response } from 'express';
import path from 'path';
import fs from 'fs';
import mammoth from 'mammoth';
import { ContentStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, authorize, AuthRequest } from '../middlewares/auth.middleware';
import { uploadDocument } from '../middlewares/upload.middleware';
import { AppError } from '../middlewares/error.middleware';
import { stripHtmlTags } from '../utils/sanitize';
import { toSlug } from '../utils/slug';

const router = Router();

function fixMojibake(rawName: string): string {
  try {
    // Chỉ giải mã lại nếu chuỗi chỉ gồm ký tự Latin-1 (<= 255) và có dấu hiệu UTF-8 bị đọc nhầm
    if (/[^\u0000-\u00ff]/.test(rawName)) return rawName;
    if (!/[ÃÂÆÐ]/.test(rawName)) return rawName;
    const decoded = Buffer.from(rawName, 'latin1').toString('utf8');
    return decoded.includes('\ufffd') ? rawName : decoded;
  } catch {
    return rawName;
  }
}

function getSafeDownloadFilename(doc: {
  title: string;
  fileName: string;
  fileType: string;
}): { utf8Name: string; asciiName: string } {
  const fixedFileName = fixMojibake(doc.fileName || '');
  const ext = doc.fileType ? `.${doc.fileType.replace(/^\./, '')}` : path.extname(fixedFileName);
  const rawBase = path.basename(fixedFileName || doc.title, path.extname(fixedFileName || ''));
  const utf8Base = (rawBase || doc.title || 'tai-lieu').replace(/[\\/:*?"<>|]/g, '_').trim();
  const utf8Name = utf8Base.toLowerCase().endsWith(ext.toLowerCase())
    ? utf8Base
    : `${utf8Base}${ext}`;
  const asciiBase = toSlug(utf8Base) || 'tai-lieu';
  const asciiName = `${asciiBase}${ext}`;
  return { utf8Name, asciiName };
}

function serializeDoc<T extends { fileSizeBytes: bigint; fileName: string }>(doc: T) {
  return {
    ...doc,
    fileName: fixMojibake(doc.fileName),
    fileSizeBytes: Number(doc.fileSizeBytes),
  };
}

/**
 * @swagger
 * tags:
 *   name: Documents
 *   description: Chia sẻ và tải tài liệu học tập CNTT
 */

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const search = (req.query.search as string)?.trim();
    const categoryId = req.query.categoryId
      ? Number(req.query.categoryId)
      : undefined;

    const where = {
      status: 'PUBLISHED' as ContentStatus,
      ...(categoryId && { categoryId }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [total, docs] = await Promise.all([
      prisma.document.count({ where }),
      prisma.document.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          uploader: {
            select: { id: true, fullName: true, role: true, avatarUrl: true },
          },
          category: { select: { id: true, name: true, slug: true } },
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        items: docs.map(serializeDoc),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  authenticate,
  uploadDocument.single('file'),
  async (req: AuthRequest, res: Response, next) => {
    try {
      if (!req.file) {
        throw new AppError('Vui lòng đính kèm file tài liệu', 400);
      }

      const body = z
        .object({
          title: z
            .string()
            .trim()
            .transform(stripHtmlTags)
            .refine((v) => v.length >= 3 && v.length <= 255, 'Tên tài liệu từ 3 đến 255 ký tự'),
          description: z
            .string()
            .trim()
            .max(1000)
            .transform(stripHtmlTags)
            .optional(),
          categoryId: z.coerce.number().int().positive().optional(),
        })
        .parse(req.body);

      // Giảng viên và Admin đăng tài liệu được duyệt tự động; Sinh viên chờ duyệt
      const autoPublish =
        req.user!.role === 'ADMIN' || req.user!.role === 'LECTURER';

      const decodedFileName = fixMojibake(req.file.originalname);
      const doc = await prisma.document.create({
        data: {
          title: body.title,
          description: body.description,
          categoryId: body.categoryId,
          fileUrl: `/uploads/documents/${req.file.filename}`,
          fileName: decodedFileName,
          fileType: path.extname(decodedFileName).replace('.', '').toLowerCase(),
          fileSizeBytes: BigInt(req.file.size),
          status: autoPublish ? 'PUBLISHED' : 'PENDING',
          uploaderId: req.user!.userId,
        },
      });

      res.status(201).json({ success: true, data: serializeDoc(doc) });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/:id/preview', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) throw new AppError('Không tìm thấy tài liệu', 404);

    const filePath = path.resolve(
      __dirname,
      '../../uploads/documents',
      path.basename(doc.fileUrl)
    );
    if (!fs.existsSync(filePath)) {
      throw new AppError('File không tồn tại trên máy chủ', 404);
    }

    const mimeMap: Record<string, string> = {
      pdf: 'application/pdf',
      txt: 'text/plain; charset=utf-8',
      md: 'text/markdown; charset=utf-8',
    };
    const contentType =
      mimeMap[doc.fileType.toLowerCase()] || 'application/octet-stream';
    const { utf8Name, asciiName } = getSafeDownloadFilename(doc);

    // Cho phép nhúng vào iframe từ Frontend (localhost:5173)
    res.removeHeader('X-Frame-Options');
    res.removeHeader('Content-Security-Policy');
    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(utf8Name)}`
    );
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    next(err);
  }
});

// Chuyển đổi nội dung file .docx sang HTML để xem trước trực tiếp trên trình duyệt
router.get('/:id/preview-docx', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) throw new AppError('Không tìm thấy tài liệu', 404);
    if (doc.fileType.toLowerCase() !== 'docx') {
      throw new AppError('Chỉ hỗ trợ xem trước trực tiếp định dạng .docx', 400);
    }

    const filePath = path.resolve(
      __dirname,
      '../../uploads/documents',
      path.basename(doc.fileUrl)
    );
    if (!fs.existsSync(filePath)) {
      throw new AppError('File không tồn tại trên máy chủ', 404);
    }

    const result = await mammoth.convertToHtml({ path: filePath });
    const safeHtml = result.value.replace(
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      ''
    );

    res.json({ success: true, data: { html: safeHtml } });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/download', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) throw new AppError('Không tìm thấy tài liệu', 404);

    const filePath = path.resolve(
      __dirname,
      '../../uploads/documents',
      path.basename(doc.fileUrl)
    );
    if (!fs.existsSync(filePath)) {
      throw new AppError('File không tồn tại trên máy chủ', 404);
    }

    await prisma.document.update({
      where: { id: doc.id },
      data: { downloadCount: { increment: 1 } },
    });

    const { utf8Name, asciiName } = getSafeDownloadFilename(doc);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(utf8Name)}`
    );
    res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/moderate',
  authenticate,
  authorize('ADMIN', 'LECTURER'),
  async (req: AuthRequest, res: Response, next) => {
    try {
      const id = String(req.params.id);
      const body = z
        .object({
          status: z.nativeEnum(ContentStatus),
          rejectReason: z.string().optional(),
        })
        .parse(req.body);

      const updated = await prisma.document.update({
        where: { id },
        data: body,
      });
      res.json({ success: true, data: serializeDoc(updated) });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
