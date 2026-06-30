import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { issueSchema } from "@/utils/validators";
import type { Category } from "@prisma/client";

// GET /api/issues - List issues with filters
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") as Category | null;
    const sort = searchParams.get("sort") || "latest";
    const lat = searchParams.get("lat");
    const lng = searchParams.get("lng");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "12");
    const search = searchParams.get("search");

    const where: Record<string, unknown> = {};
    if (category) where.category = category;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    let orderBy: Record<string, string> = {};
    if (sort === "latest") orderBy = { createdAt: "desc" };
    else if (sort === "oldest") orderBy = { createdAt: "asc" };

    const [issues, total] = await Promise.all([
      prisma.issue.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              profileImage: true,
            },
          },
          _count: {
            select: {
              comments: true,
              verifications: true,
            },
          },
          verifications: {
            select: { status: true },
          },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.issue.count({ where }),
    ]);

    // Compute verification counts
    const issuesWithCounts = issues.map((issue) => {
      const verifiedCount = issue.verifications.filter(
        (v) => v.status === "VERIFIED"
      ).length;
      const falseCount = issue.verifications.filter(
        (v) => v.status === "FALSE"
      ).length;

      const { verifications, ...rest } = issue;
      return {
        ...rest,
        verifiedCount,
        falseCount,
      };
    });

    // Sort by most verified if requested
    if (sort === "verified") {
      issuesWithCounts.sort((a, b) => b.verifiedCount - a.verifiedCount);
    }

    // Sort by nearby if coordinates provided
    if (sort === "nearby" && lat && lng) {
      const userLat = parseFloat(lat);
      const userLng = parseFloat(lng);
      issuesWithCounts.sort((a, b) => {
        const distA = Math.sqrt(
          Math.pow(a.latitude - userLat, 2) +
            Math.pow(a.longitude - userLng, 2)
        );
        const distB = Math.sqrt(
          Math.pow(b.latitude - userLat, 2) +
            Math.pow(b.longitude - userLng, 2)
        );
        return distA - distB;
      });
    }

    return NextResponse.json({
      success: true,
      data: issuesWithCounts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get issues error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/issues - Create new issue
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = issueSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const { title, description, category, latitude, longitude, address, taggedUserIds } =
      validation.data;

    const issue = await prisma.issue.create({
      data: {
        title,
        description,
        category,
        latitude,
        longitude,
        address: address || null,
        imageUrl: body.imageUrl || null,
        userId: user.id,
        tags: taggedUserIds?.length
          ? {
              create: taggedUserIds.map((userId: string) => ({
                userId,
              })),
            }
          : undefined,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            profileImage: true,
          },
        },
        tags: {
          include: {
            user: {
              select: { id: true, name: true, username: true },
            },
          },
        },
      },
    });

    // Create notifications for tagged users
    if (taggedUserIds?.length) {
      await prisma.notification.createMany({
        data: taggedUserIds.map((taggedUserId: string) => ({
          userId: taggedUserId,
          message: `${user.name} tagged you in an issue: "${title}"`,
          issueId: issue.id,
        })),
      });
    }

    return NextResponse.json(
      { success: true, data: issue, message: "Issue created successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create issue error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
