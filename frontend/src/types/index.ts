export type UserRole = 'STUDENT' | 'LECTURER' | 'ADMIN';
export type PostType = 'BLOG' | 'QUESTION';
export type ContentStatus = 'DRAFT' | 'PENDING' | 'PUBLISHED' | 'REJECTED';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  memberCode?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  reputation: number;
  createdAt?: string;
  _count?: {
    posts: number;
    documents: number;
    comments: number;
  };
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  _count?: {
    posts: number;
    documents: number;
  };
}

export interface Tag {
  id: number;
  name: string;
  slug: string;
  _count?: {
    postTags: number;
  };
}

export interface CommentItem {
  id: string;
  content: string;
  postId: string;
  userId: string;
  parentId?: string | null;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    avatarUrl?: string | null;
    role: UserRole;
    reputation: number;
  };
}

export interface PostItem {
  id: string;
  title: string;
  slug: string;
  content: string;
  type: PostType;
  status: ContentStatus;
  viewCount: number;
  isPinned: boolean;
  images?: string[];
  acceptedCommentId?: string | null;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    fullName: string;
    avatarUrl?: string | null;
    role: UserRole;
    reputation: number;
    bio?: string | null;
  };
  category?: Category | null;
  tags: Tag[];
  voteScore: number;
  userVote?: number;
  isBookmarked?: boolean;
  comments?: CommentItem[];
  _count?: {
    comments: number;
    bookmarks: number;
  };
}

export interface DocumentItem {
  id: string;
  title: string;
  description?: string | null;
  fileUrl: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  downloadCount: number;
  status: ContentStatus;
  createdAt: string;
  uploader: {
    id: string;
    fullName: string;
    role: UserRole;
    avatarUrl?: string | null;
  };
  category?: Category | null;
}

export interface NotificationItem {
  id: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}
