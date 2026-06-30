import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { verifyIssueResolution } from "@/lib/gemini";

export async function POST(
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
    const body = await request.json();
    const { resolvedImageUrl, resolvedDescription } = body;

    if (!resolvedImageUrl) {
      return NextResponse.json(
        { success: false, error: "Resolution image URL is required" },
        { status: 400 }
      );
    }

    if (!resolvedDescription || resolvedDescription.trim().length < 10) {
      return NextResponse.json(
        { success: false, error: "Resolution description must be at least 10 characters long" },
        { status: 400 }
      );
    }

    // Find the issue
    const issue = await prisma.issue.findUnique({
      where: { id },
      include: {
        comments: { select: { userId: true } },
        verifications: { select: { userId: true } },
        tags: { select: { userId: true } },
      },
    });

    if (!issue) {
      return NextResponse.json(
        { success: false, error: "Issue not found" },
        { status: 404 }
      );
    }

    if (issue.status === "RESOLVED") {
      return NextResponse.json(
        { success: false, error: "Issue is already resolved" },
        { status: 400 }
      );
    }

    // Validate with Gemini AI
    const aiResult = await verifyIssueResolution(
      issue.title,
      issue.description,
      issue.imageUrl,
      resolvedImageUrl,
      resolvedDescription
    );

    if (aiResult.resolved) {
      // Update database
      await prisma.issue.update({
        where: { id },
        data: {
          status: "RESOLVED",
          resolvedImageUrl,
          resolvedDescription: resolvedDescription.trim(),
          resolvedAt: new Date(),
        },
      });

      // Get unique users involved in this issue (commenters, verifiers, tagged) to notify them
      const involvedUserIds = new Set<string>();
      issue.comments.forEach((c) => involvedUserIds.add(c.userId));
      issue.verifications.forEach((v) => involvedUserIds.add(v.userId));
      issue.tags.forEach((t) => involvedUserIds.add(t.userId));
      
      // Add creator to involved list if they aren't the one resolving
      if (issue.userId !== user.id) {
        involvedUserIds.add(issue.userId);
      }
      
      // Exclude the resolver (the current logged-in user)
      involvedUserIds.delete(user.id);

      if (involvedUserIds.size > 0) {
        await prisma.notification.createMany({
          data: Array.from(involvedUserIds).map((userId) => ({
            userId,
            message: `The issue "${issue.title}" has been marked as RESOLVED!`,
            issueId: issue.id,
          })),
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        resolved: aiResult.resolved,
        reason: aiResult.reason,
      },
    });
  } catch (error) {
    console.error("Resolve issue endpoint error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
