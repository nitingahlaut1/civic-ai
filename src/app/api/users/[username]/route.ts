import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// GET /api/users/[username] - Get user profile
export async function GET(
  request: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await params;
    const currentUser = await getCurrentUser();

    const user = await prisma.user.findUnique({
      where: { username: username.toLowerCase() },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        profileImage: true,
        createdAt: true,
        issues: {
          include: {
            _count: {
              select: { comments: true, verifications: true },
            },
            verifications: {
              select: { status: true },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        comments: {
          include: {
            issue: {
              select: { id: true, title: true },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
        verifications: {
          include: {
            issue: {
              select: { id: true, title: true, category: true },
            },
          },
          orderBy: { id: "desc" },
          take: 20,
        },
        _count: {
          select: {
            issues: true,
            comments: true,
            verifications: true,
            followers: true,
            following: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    // Check if the current user is following this profile
    let isFollowing = false;
    if (currentUser && currentUser.id !== user.id) {
      const followRelation = await prisma.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: currentUser.id,
            followingId: user.id,
          },
        },
      });
      isFollowing = !!followRelation;
    }

    return NextResponse.json({
      success: true,
      data: {
        ...user,
        isFollowing,
      },
    });
  } catch (error) {
    console.error("Get user error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
