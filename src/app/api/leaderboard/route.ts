import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        username: true,
        profileImage: true,
        createdAt: true,
        issues: {
          select: {
            id: true,
            verifications: {
              select: {
                status: true,
              },
            },
          },
        },
        _count: {
          select: {
            followers: true,
          },
        },
      },
    });

    const leaderboard = users.map((user) => {
      // Calculate how many verified issues this user has
      let verifiedIssuesCount = 0;
      let totalVerifications = 0;

      user.issues.forEach((issue) => {
        const verifiedVal = issue.verifications.filter(
          (v) => v.status === "VERIFIED"
        ).length;
        const falseVal = issue.verifications.filter(
          (v) => v.status === "FALSE"
        ).length;

        totalVerifications += verifiedVal;

        if (verifiedVal > 0 && verifiedVal >= falseVal) {
          verifiedIssuesCount++;
        }
      });

      return {
        id: user.id,
        name: user.name,
        username: user.username,
        profileImage: user.profileImage,
        createdAt: user.createdAt,
        verifiedIssuesCount,
        totalVerifications,
        followersCount: user._count.followers,
        score: verifiedIssuesCount * 10 + totalVerifications * 2, // scoring algorithm
      };
    });

    // Sort by verified issues count descending, then total verifications descending
    leaderboard.sort((a, b) => {
      if (b.verifiedIssuesCount !== a.verifiedIssuesCount) {
        return b.verifiedIssuesCount - a.verifiedIssuesCount;
      }
      return b.totalVerifications - a.totalVerifications;
    });

    // Take top 10
    const topTen = leaderboard.slice(0, 10);

    return NextResponse.json({
      success: true,
      data: topTen,
    });
  } catch (error) {
    console.error("Leaderboard error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
