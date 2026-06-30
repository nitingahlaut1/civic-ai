import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { verifySchema } from "@/utils/validators";

// POST /api/issues/[id]/verify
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

    const validation = verifySchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    // Check issue exists
    const issue = await prisma.issue.findUnique({
      where: { id },
      select: { id: true, title: true, userId: true },
    });

    if (!issue) {
      return NextResponse.json(
        { success: false, error: "Issue not found" },
        { status: 404 }
      );
    }

    // Check if already verified by this user
    const existing = await prisma.issueVerification.findUnique({
      where: {
        issueId_userId: {
          issueId: id,
          userId: user.id,
        },
      },
    });

    if (existing) {
      // Update existing verification
      if (existing.status === validation.data.status) {
        // Remove verification (toggle off)
        await prisma.issueVerification.delete({
          where: { id: existing.id },
        });
        return NextResponse.json({
          success: true,
          message: "Verification removed",
          data: null,
        });
      } else {
        // Change verification status
        const updated = await prisma.issueVerification.update({
          where: { id: existing.id },
          data: { status: validation.data.status },
        });
        return NextResponse.json({
          success: true,
          message: "Verification updated",
          data: updated,
        });
      }
    }

    // Create new verification
    const verification = await prisma.issueVerification.create({
      data: {
        issueId: id,
        userId: user.id,
        status: validation.data.status,
      },
    });

    // Notify issue creator
    if (issue.userId !== user.id) {
      const statusText =
        validation.data.status === "VERIFIED" ? "verified" : "flagged as false";
      await prisma.notification.create({
        data: {
          userId: issue.userId,
          message: `${user.name} ${statusText} your issue: "${issue.title}"`,
          issueId: issue.id,
        },
      });
    }

    return NextResponse.json(
      { success: true, data: verification },
      { status: 201 }
    );
  } catch (error) {
    console.error("Verify issue error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
