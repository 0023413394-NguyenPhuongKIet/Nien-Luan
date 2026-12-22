export function toSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function uniqueSlug(text: string): string {
  const base = toSlug(text) || 'item';
  const suffix = Math.random().toString(36).substring(2, 7);
  return `${base}-${suffix}`;
}
