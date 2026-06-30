import { Category, VerificationStatus } from "@prisma/client";

export type { Category, VerificationStatus };

export interface UserPublic {
  id: string;
  name: string;
  username: string;
  email: string;
  profileImage: string | null;
  createdAt: string;
}

export interface IssueWithDetails {
  id: string;
  title: string;
  description: string;
  category: Category;
  latitude: number;
  longitude: number;
  address: string | null;
  imageUrl: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    username: string;
    profileImage: string | null;
  };
  _count: {
    comments: number;
    verifications: number;
  };
  verifiedCount: number;
  falseCount: number;
  status: string;
  resolvedImageUrl: string | null;
  resolvedDescription: string | null;
  resolvedAt: string | null;
}

export interface IssueDetail extends IssueWithDetails {
  comments: CommentWithUser[];
  verifications: VerificationWithUser[];
  tags: TagWithUser[];
}

export interface CommentWithUser {
  id: string;
  text: string;
  userId: string;
  issueId: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    username: string;
    profileImage: string | null;
  };
}

export interface VerificationWithUser {
  id: string;
  issueId: string;
  userId: string;
  status: VerificationStatus;
  user: {
    id: string;
    name: string;
    username: string;
  };
}

export interface TagWithUser {
  id: string;
  issueId: string;
  userId: string;
  user: {
    id: string;
    name: string;
    username: string;
  };
}

export interface NotificationType {
  id: string;
  userId: string;
  message: string;
  issueId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  username: string;
  email: string;
  profileImage: string | null;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
