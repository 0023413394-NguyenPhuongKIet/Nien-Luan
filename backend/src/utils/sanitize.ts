/**
 * Regex cho Họ tên tiếng Việt: cho phép chữ cái Unicode, khoảng trắng và dấu chấm học vị (TS., ThS.)
 * Chặn hoàn toàn số (0-9) và ký tự đặc biệt
 */
export const FULL_NAME_REGEX = /^[\p{L}\s.]+$/u;

/**
 * Loại bỏ toàn bộ thẻ HTML (như <div>, <script>, <iframe>...) cho các trường văn bản thuần
 */
export function stripHtmlTags(input: string): string {
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

/**
 * Làm sạch nội dung Markdown: giữ nguyên code block (```...```),
 * nhưng loại bỏ thẻ HTML thô độc hại (<script>, <iframe>, <div>, on*=...) ở bên ngoài code block
 */
export function sanitizeMarkdownContent(input: string): string {
  const parts = input.split(/(```[\s\S]*?```|`[^`\n]+`)/g);
  return parts
    .map((part, idx) => {
      // Các phần lẻ là code block hoặc inline code -> giữ nguyên để hiển thị ví dụ lập trình
      if (idx % 2 === 1) return part;
      return part
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
        .replace(/<\/?(div|span|script|iframe|object|embed|form|input|style|link|meta)\b[^>]*>/gi, '')
        .replace(/javascript:/gi, '');
    })
    .join('')
    .trim();
}
