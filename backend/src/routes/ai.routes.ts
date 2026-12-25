import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { authenticate, AuthRequest } from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/error.middleware';
import { stripHtmlTags } from '../utils/sanitize';

const router = Router();

const OUT_OF_SCOPE_REPLY =
  'Xin lỗi, tôi chỉ hỗ trợ giải đáp các câu hỏi liên quan đến kiến thức và chuyên ngành Công nghệ thông tin.';

const OFF_TOPIC_PATTERNS = [
  /ăn gì|món ăn|nấu ăn|công thức nấu|nhà hàng|trà sữa|cà phê/i,
  /thời tiết|nắng|mưa|dự báo/i,
  /bóng đá|tỷ số|world cup|euro|xổ số|lô đề|vé số/i,
  /tình yêu|người yêu|tán gái|tử vi|cung hoàng đạo|bói toán/i,
  /du lịch|khách sạn|vé máy bay|giá vàng/i,
];

const IT_HINT_PATTERN =
  /\b(code|lập trình|web|app|api|sql|database|csdl|postgres|mysql|mongo|redis|react|reactjs|next|nextjs|vue|angular|node|nodejs|js|ts|typescript|python|java|c\+\+|c#|php|html|css|docker|kubernetes|k8s|git|github|gitlab|linux|ai|ml|llm|rag|mạng|network|tcp|http|https|bảo mật|security|xss|jwt|thuật toán|algorithm|big-o|oop|solid|cloud|server|frontend|backend|fullstack|mobile|flutter|dev|bug|test|nien luan|niên luận|cntt)\b/i;

async function callGemini(
  systemInstruction: string,
  userPrompt: string,
  maxOutputTokens = 350
): Promise<{ text: string; tokensUsed: number }> {
  if (!env.geminiApiKey) {
    throw new AppError('GEMINI_API_KEY chưa được cấu hình trên máy chủ', 503);
  }

  const candidateModels = Array.from(
    new Set([
      'gemini-3.5-flash-lite',
      'gemini-3.5-flash',
      'gemini-3.6-flash',
      'gemini-3.7-flash',
      env.geminiModel,
      'gemini-flash-lite-latest',
    ])
  );

  let lastStatus = 502;
  for (const model of candidateModels) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.geminiApiKey}`;

    let response: globalThis.Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            maxOutputTokens,
            temperature: 0.3,
          },
        }),
      });
    } catch (netErr) {
      console.error(`[Gemini Network/Timeout Error - ${model}]`, netErr);
      lastStatus = 504;
      continue;
    }

    if (response.ok) {
      const json: any = await response.json();
      const text =
        json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
        OUT_OF_SCOPE_REPLY;
      const tokensUsed = Number(json?.usageMetadata?.totalTokenCount || 0);
      return { text, tokensUsed };
    }

    lastStatus = response.status;
    const errText = await response.text();
    console.error(`[Gemini API Error - ${model}]`, errText);

    // Nếu model quá tải (503) hoặc ngừng hỗ trợ (404), tự động thử model dự phòng tiếp theo
    if (response.status === 503 || response.status === 404) {
      continue;
    }

    if (response.status === 403) {
      throw new AppError(
        'API Key Gemini chưa được cấp quyền Free Tier trên Project này (lỗi 403). Hãy tạo Project/API Key mới tại aistudio.google.com/apikey.',
        502
      );
    }
    if (response.status === 429) {
      throw new AppError(
        'Đã vượt giới hạn lượt gọi miễn phí của Gemini (lỗi 429). Vui lòng thử lại sau ít phút.',
        429
      );
    }
    throw new AppError('Không thể kết nối dịch vụ AI lúc này', 502);
  }

  throw new AppError(
    lastStatus === 503
      ? 'Máy chủ AI đang quá tải tạm thời (lỗi 503). Vui lòng thử lại sau vài giây.'
      : 'Không thể kết nối dịch vụ AI lúc này',
    502
  );
}

/**
 * @swagger
 * tags:
 *   name: AI Assistant
 *   description: Trợ lý AI CNTT (Kho 500+ câu hỏi & Smart Cache tiết kiệm token)
 */

router.get('/stats', async (_req, res, next) => {
  try {
    const [totalQuestions, seedCount, learnedCount, kbHits, postCacheHits] =
      await Promise.all([
        prisma.aiKnowledgeBase.count(),
        prisma.aiKnowledgeBase.count({ where: { source: 'SEED' } }),
        prisma.aiKnowledgeBase.count({ where: { source: 'AI_LEARNED' } }),
        prisma.aiKnowledgeBase.aggregate({ _sum: { hitCount: true } }),
        prisma.aiPostCache.aggregate({ _sum: { hitCount: true } }),
      ]);

    res.json({
      success: true,
      data: {
        totalQuestions,
        seedCount,
        learnedCount,
        totalCacheHits:
          (kbHits._sum.hitCount || 0) + (postCacheHits._sum.hitCount || 0),
        hasGeminiKey: Boolean(env.geminiApiKey),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Hỏi đáp với Trợ lý CNTT (Ưu tiên tìm trong Kho 500+ câu trước, rồi mới gọi AI nếu là câu CNTT mới)
router.post('/ask', async (req, res, next) => {
  try {
    const { question } = z
      .object({
        question: z
          .string()
          .trim()
          .transform(stripHtmlTags)
          .refine((v) => v.length >= 3 && v.length <= 500, 'Câu hỏi từ 3 đến 500 ký tự'),
      })
      .parse(req.body);

    // 1. Chặn nhanh các câu hỏi rõ ràng ngoài phạm vi CNTT (0 token)
    const looksOffTopic =
      OFF_TOPIC_PATTERNS.some((re) => re.test(question)) &&
      !IT_HINT_PATTERN.test(question);
    if (looksOffTopic) {
      res.json({
        success: true,
        data: {
          answer: OUT_OF_SCOPE_REPLY,
          source: 'OUT_OF_SCOPE',
          tokensUsed: 0,
        },
      });
      return;
    }

    // 2. Tìm kiếm trong Kho tri thức 500+ câu hỏi (pg_trgm similarity, có fallback ILIKE)
    // Dùng ngưỡng 0.45 cho câu dài, hoặc khớp chính xác từ khóa ngắn trong question/answer
    const isShortQuery = question.split(/\s+/).length <= 3;
    let matches: Array<{
      id: string;
      category: string;
      question: string;
      answer: string;
      source: string;
      sim: number;
    }> = [];

    try {
      matches = await prisma.$queryRaw`
        SELECT id, category, question, answer, source,
               similarity(LOWER(question), LOWER(${question})) AS sim
        FROM ai_knowledge_base
        WHERE similarity(LOWER(question), LOWER(${question})) >= ${isShortQuery ? 0.5 : 0.45}
           OR (
             ${isShortQuery} = true
             AND (
               LOWER(question) LIKE '%' || LOWER(${question}) || '%'
               OR LOWER(answer) LIKE '%' || LOWER(${question}) || '%'
             )
           )
        ORDER BY sim DESC, LENGTH(question) ASC
        LIMIT 1
      `;
    } catch (pgTrgmErr) {
      console.warn('[pg_trgm fallback to ILIKE]', pgTrgmErr);
      matches = await prisma.$queryRaw`
        SELECT id, category, question, answer, source,
               CASE WHEN LOWER(question) LIKE '%' || LOWER(${question}) || '%' THEN 0.7 ELSE 0.5 END AS sim
        FROM ai_knowledge_base
        WHERE LOWER(question) LIKE '%' || LOWER(${question}) || '%'
           OR LOWER(answer) LIKE '%' || LOWER(${question}) || '%'
        ORDER BY sim DESC, LENGTH(question) ASC
        LIMIT 1
      `;
    }

    if (matches.length > 0) {
      const hit = matches[0];
      await prisma.aiKnowledgeBase.update({
        where: { id: hit.id },
        data: { hitCount: { increment: 1 } },
      });

      res.json({
        success: true,
        data: {
          answer: hit.answer,
          matchedQuestion: hit.question,
          category: hit.category,
          similarity: Number(hit.sim.toFixed(2)),
          source: hit.source === 'AI_LEARNED' ? 'AI_CACHE' : 'KNOWLEDGE_BASE',
          tokensUsed: 0,
        },
      });
      return;
    }

    // 3. Nếu chưa có trong kho & chưa gắn GEMINI_API_KEY:
    // Không tự ý gán "Ngoài phạm vi" cho các từ khóa công nghệ mới; chỉ báo cần GEMINI_API_KEY
    if (!env.geminiApiKey) {
      res.json({
        success: true,
        data: {
          answer:
            'Câu hỏi này chưa có kết quả khớp chính xác trong kho 500 câu dữ liệu sẵn. Hãy cấu hình GEMINI_API_KEY trong file .env để AI tự động phân loại phạm vi CNTT, trả lời kiến thức mới và lưu vào kho.',
          source: 'NEEDS_API_KEY',
          tokensUsed: 0,
        },
      });
      return;
    }

    // 4. Gọi Gemini API với giới hạn token chặt chẽ & ép phạm vi CNTT
    const systemPrompt = `Bạn là trợ lý học tập chuyên ngành Công nghệ thông tin (CNTT).
Quy tắc BẮT BUỘC:
1. Nếu câu hỏi KHÔNG liên quan đến CNTT, lập trình, phần mềm, phần cứng, dữ liệu, mạng, bảo mật hoặc AI, hãy trả lời CHÍNH XÁC 1 dòng duy nhất sau đây và không nói gì thêm:
${OUT_OF_SCOPE_REPLY}
2. Nếu câu hỏi liên quan đến kiến thức CNTT mới mẻ, hãy trả lời ngắn gọn, trọn vẹn câu, dễ hiểu bằng tiếng Việt (tối đa 120 chữ).`;

    const aiRes = await callGemini(systemPrompt, question, 700);

    const isRefusal =
      aiRes.text.includes('chỉ hỗ trợ giải đáp các câu hỏi liên quan đến kiến thức') ||
      aiRes.text === OUT_OF_SCOPE_REPLY;

    if (isRefusal) {
      res.json({
        success: true,
        data: {
          answer: OUT_OF_SCOPE_REPLY,
          source: 'OUT_OF_SCOPE',
          tokensUsed: aiRes.tokensUsed,
        },
      });
      return;
    }

    // Lưu câu trả lời AI mới vào PostgreSQL để tái sử dụng về sau
    await prisma.aiKnowledgeBase.create({
      data: {
        category: 'Kiến thức CNTT mới (AI)',
        question,
        answer: aiRes.text,
        source: 'AI_LEARNED',
        tokensUsed: aiRes.tokensUsed,
      },
    });

    res.json({
      success: true,
      data: {
        answer: aiRes.text,
        source: 'AI_GENERATED',
        tokensUsed: aiRes.tokensUsed,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Tóm tắt bài viết bằng AI (có cache theo postId)
router.post(
  '/post-summary',
  authenticate,
  async (req: AuthRequest, res: Response, next) => {
    try {
      const { postId } = z.object({ postId: z.string().uuid() }).parse(req.body);

      const cached = await prisma.aiPostCache.findUnique({
        where: { postId_taskType: { postId, taskType: 'SUMMARY' } },
      });
      if (cached) {
        await prisma.aiPostCache.update({
          where: { postId_taskType: { postId, taskType: 'SUMMARY' } },
          data: { hitCount: { increment: 1 } },
        });
        res.json({
          success: true,
          data: { text: cached.responseText, cached: true, tokensUsed: 0 },
        });
        return;
      }

      const post = await prisma.post.findUnique({ where: { id: postId } });
      if (!post) throw new AppError('Không tìm thấy bài viết', 404);

      if (!env.geminiApiKey) {
        // Fallback tóm tắt cục bộ không tốn token khi chưa gắn GEMINI_API_KEY
        const plain = post.content.replace(/[#*`>]/g, '').trim();
        const fallback = `Tóm tắt nhanh (${post.title}): ${plain.slice(0, 260)}${plain.length > 260 ? '...' : ''}`;
        res.json({
          success: true,
          data: { text: fallback, cached: false, tokensUsed: 0 },
        });
        return;
      }

      const snippet = post.content.slice(0, 3500);
      const aiRes = await callGemini(
        'Tóm tắt bài viết CNTT sau thành 3-4 gạch đầu dòng ngắn gọn bằng tiếng Việt (tối đa 140 chữ).',
        `Tiêu đề: ${post.title}\n\nNội dung:\n${snippet}`,
        600
      );

      await prisma.aiPostCache.create({
        data: {
          postId,
          taskType: 'SUMMARY',
          responseText: aiRes.text,
          tokensUsed: aiRes.tokensUsed,
        },
      });

      res.json({
        success: true,
        data: { text: aiRes.text, cached: false, tokensUsed: aiRes.tokensUsed },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
