import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// GET /api/issues/[id] - Get issue details
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const issue = await prisma.issue.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            profileImage: true,
            createdAt: true,
          },
        },
        comments: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                profileImage: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        verifications: {
          include: {
            user: {
              select: { id: true, name: true, username: true },
            },
          },
        },
        tags: {
          include: {
            user: {
              select: { id: true, name: true, username: true },
            },
          },
        },
        _count: {
          select: {
            comments: true,
            verifications: true,
          },
        },
      },
    });

    if (!issue) {
      return NextResponse.json(
        { success: false, error: "Issue not found" },
        { status: 404 }
      );
    }

    const verifiedCount = issue.verifications.filter(
      (v) => v.status === "VERIFIED"
    ).length;
    const falseCount = issue.verifications.filter(
      (v) => v.status === "FALSE"
    ).length;

    return NextResponse.json({
      success: true,
      data: { ...issue, verifiedCount, falseCount },
    });
  } catch (error) {
    console.error("Get issue error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE /api/issues/[id] - Delete own issue
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const issue = await prisma.issue.findUnique({
      where: { id },
      select: { userId: true },
    });

    if (!issue) {
      return NextResponse.json(
        { success: false, error: "Issue not found" },
        { status: 404 }
      );
    }

    if (issue.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: "Not authorized to delete this issue" },
        { status: 403 }
      );
    }

    await prisma.issue.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: "Issue deleted successfully",
    });
  } catch (error) {
    console.error("Delete issue error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
