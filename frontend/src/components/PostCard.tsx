import { Link } from 'react-router-dom';
import {
  ArrowBigUp,
  MessageSquare,
  Eye,
  Pin,
  CheckCircle2,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { PostItem } from '../types';
import { RoleBadge } from './RoleBadge';
import { ImageGallery } from './ImageGallery';

export function PostCard({ post }: { post: PostItem }) {
  const isQuestion = post.type === 'QUESTION';
  const commentCount = post._count?.comments ?? 0;

  return (
    <article className="bg-white rounded-2xl border border-ocean-100 hover:border-ocean-300 shadow-sm hover:shadow-md transition p-5">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          {post.isPinned && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
              <Pin className="w-3 h-3" />
              Ghim
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              isQuestion
                ? 'bg-sky-100 text-ocean-800 border border-ocean-200'
                : 'bg-ocean-600 text-white'
            }`}
          >
            {isQuestion ? (
              <HelpCircle className="w-3.5 h-3.5" />
            ) : (
              <BookOpen className="w-3.5 h-3.5" />
            )}
            {isQuestion ? 'Hỏi đáp Q&A' : 'Bài viết'}
          </span>
          {post.category && (
            <span className="text-xs font-medium text-ocean-600 bg-ocean-50 px-2.5 py-0.5 rounded-full">
              {post.category.name}
            </span>
          )}
          {isQuestion && post.acceptedCommentId && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Đã giải quyết
            </span>
          )}
        </div>

        <span className="text-xs text-slate-400">
          {new Date(post.createdAt).toLocaleDateString('vi-VN')}
        </span>
      </div>

      <Link
        to={`/posts/${post.slug}`}
        className="block text-lg font-bold text-slate-800 hover:text-ocean-700 transition mb-2 line-clamp-2"
      >
        {post.title}
      </Link>

      <p className="text-sm text-slate-600 line-clamp-2 mb-3">
        {post.content.replace(/[#*`>]/g, '').slice(0, 180)}...
      </p>

      {post.images && post.images.length > 0 && (
        <ImageGallery images={post.images} compact />
      )}

      {post.tags && post.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {post.tags.map((t) => (
            <Link
              key={t.id}
              to={`/?tag=${t.slug}`}
              className="text-xs px-2.5 py-0.5 rounded-lg bg-ocean-50/80 text-ocean-700 border border-ocean-100 hover:bg-ocean-100 transition"
            >
              #{t.name}
            </Link>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-ocean-100 text-ocean-700 font-bold flex items-center justify-center">
            {post.author.fullName.charAt(0).toUpperCase()}
          </div>
          <span className="font-medium text-slate-700">
            {post.author.fullName}
          </span>
          <RoleBadge role={post.author.role} />
        </div>

        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1 text-ocean-700 font-medium">
            <ArrowBigUp className="w-4 h-4" />
            {post.voteScore}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="w-4 h-4 text-ocean-500" />
            {commentCount}
          </span>
          <span className="inline-flex items-center gap-1">
            <Eye className="w-4 h-4 text-slate-400" />
            {post.viewCount}
          </span>
        </div>
      </div>
    </article>
  );
}
