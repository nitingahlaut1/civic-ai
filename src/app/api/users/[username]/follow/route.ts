import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const { username } = await params;
    const targetUser = await prisma.user.findUnique({
      where: { username: username.toLowerCase() },
      select: { id: true, name: true },
    });

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    if (targetUser.id === user.id) {
      return NextResponse.json(
        { success: false, error: "You cannot follow yourself" },
        { status: 400 }
      );
    }

    // Check if follow exists
    const existing = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: user.id,
          followingId: targetUser.id,
        },
      },
    });

    let following = false;
    if (existing) {
      // Unfollow
      await prisma.follow.delete({
        where: { id: existing.id },
      });
    } else {
      // Follow
      await prisma.follow.create({
        data: {
          followerId: user.id,
          followingId: targetUser.id,
        },
      });
      following = true;

      // Notify followed user
      await prisma.notification.create({
        data: {
          userId: targetUser.id,
          message: `${user.name} (@${user.username}) started following you`,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: { following },
      message: following
        ? `You followed @${username}`
        : `You unfollowed @${username}`,
    });
  } catch (error) {
    console.error("Follow error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
