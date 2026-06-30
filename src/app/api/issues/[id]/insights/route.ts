import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const issue = await prisma.issue.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        latitude: true,
        longitude: true,
        address: true,
        status: true,
      },
    });

    if (!issue) {
      return NextResponse.json(
        { success: false, error: "Issue not found" },
        { status: 404 }
      );
    }

    // Find neighboring open issues of the same category within ~2.2km (0.02 degrees)
    const latRange = 0.02;
    const lngRange = 0.02;

    const neighbors = await prisma.issue.findMany({
      where: {
        id: { not: id },
        category: issue.category,
        status: "OPEN",
        latitude: {
          gte: issue.latitude - latRange,
          lte: issue.latitude + latRange,
        },
        longitude: {
          gte: issue.longitude - lngRange,
          lte: issue.longitude + lngRange,
        },
      },
      select: {
        id: true,
        title: true,
        description: true,
        address: true,
        latitude: true,
        longitude: true,
      },
    });

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    let localInsights;

    if (apiKey) {
      try {
        localInsights = await generateLocalAIInsights(issue, neighbors, apiKey);
      } catch (err) {
        console.error("Local Gemini Insights failed, falling back to simulation:", err);
        localInsights = generateSimulatedLocalInsights(issue, neighbors);
      }
    } else {
      localInsights = generateSimulatedLocalInsights(issue, neighbors);
    }

    return NextResponse.json({
      success: true,
      data: localInsights,
    });
  } catch (error) {
    console.error("Local AI Insights API error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

async function generateLocalAIInsights(issue: any, neighbors: any[], apiKey: string) {
  const prompt = `You are a local urban infrastructure analyst AI. Analyze this reported civic issue and a list of other open issues of the same category within the immediate neighborhood (2km radius).
Evaluate if there is an emerging local trend, predict what future failure will occur if ignored, and suggest corrective actions.

Target Issue:
- Title: ${issue.title}
- Description: ${issue.description}
- Category: ${issue.category}
- Address: ${issue.address}
- Coordinates: ${issue.latitude}, ${issue.longitude}

Neighboring Open Issues of same category:
${JSON.stringify(neighbors, null, 2)}

Instructions:
1. Determine if this issue is part of a larger cluster or localized systemic failure (isPartOfCluster: true if neighbors.length > 0).
2. Rate the risk severity of this local situation (HIGH, MEDIUM, LOW).
3. Generate a "trendAnalysis" explaining the neighborhood pattern (e.g. "There are multiple reports of low pressure and muddy water in this block").
4. Predict the future impact/failure if not resolved in 14 days (e.g. "High risk of main sewage pipe burst leading to street flooding and tap contamination").
5. Provide a specific, direct recommendation for city officials or the neighborhood.

Return ONLY a raw JSON object matching the following TypeScript schema:
{
  "isPartOfCluster": boolean;
  "neighborCount": number;
  "severity": "HIGH" | "MEDIUM" | "LOW";
  "trendAnalysis": string;
  "prediction": string;
  "recommendation": string;
}

Ensure the response contains no markdown formatting, no \`\`\`json blocks, and is valid JSON.`;

  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API returned error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!textResponse) {
    throw new Error("Empty response from Gemini API");
  }

  return JSON.parse(textResponse.trim());
}

function generateSimulatedLocalInsights(issue: any, neighbors: any[]) {
  const isPartOfCluster = neighbors.length > 0;
  const neighborCount = neighbors.length;
  
  let severity: "HIGH" | "MEDIUM" | "LOW" = "LOW";
  let trendAnalysis = "";
  let prediction = "";
  let recommendation = "";

  const areaName = (issue.address || "this area").split(",")[0];

  if (isPartOfCluster) {
    severity = neighborCount >= 2 ? "HIGH" : "MEDIUM";
    
    if (issue.category === "WATER") {
      trendAnalysis = `Detected a localized water supply and plumbing breakdown in ${areaName} with ${neighborCount} other reports active.`;
      prediction = `If ignored, the localized block pressure will lead to a major pipeline rupture under the street, disrupting supply for 300+ residences and causing immediate asphalt erosion.`;
      recommendation = `Deploy a municipal acoustic leak-detection team to map the block's main line. Residents are advised to store clean water in anticipation of repairs.`;
    } else if (issue.category === "ROAD") {
      trendAnalysis = `Emerging pavement degradation trend in ${areaName} with ${neighborCount} neighboring reports.`;
      prediction = `Heavy traffic flow and stormwater runoffs will expand the existing subgrade erosion, leading to a major vehicle axle-breaking pothole or localized cave-in within 2 weeks.`;
      recommendation = `Request public works to perform immediate patch repairs. Recommend lower speed limits for local transit.`;
    } else if (issue.category === "GARBAGE") {
      trendAnalysis = `Sanitation breakdown and illegal dumping clustering around ${areaName}.`;
      prediction = `Accumulated waste will generate bio-hazards, attracting feral packs and blocking drainage canals, causing severe street waterlogging in the next rainfall.`;
      recommendation = `Deploy a heavy loader collection crew immediately and institute regular daily bin clearing runs.`;
    } else if (issue.category === "ELECTRICITY") {
      trendAnalysis = `Power infrastructure and utility instability in the ${areaName} grid sector.`;
      prediction = `Transformer overloading will trigger multiple dark streets, elevating public safety issues and potential hardware burnouts.`;
      recommendation = `Request the electricity distribution board to perform a thermal scan of neighborhood transformers.`;
    } else {
      trendAnalysis = `Emerging community hazards clustered near ${areaName}.`;
      prediction = `Potential deterioration of neighborhood standard of living and security.`;
      recommendation = `Submit cluster details to block warden for physical site inspection.`;
    }
  } else {
    // Isolated issue
    severity = "LOW";
    trendAnalysis = `This is currently an isolated ${issue.category.toLowerCase()} report with no other active reports nearby.`;
    
    if (issue.category === "WATER") {
      prediction = `A single plumbing defect. Failure to fix may cause minor localized basement dampness or individual home supply loss.`;
      recommendation = `Standard plumber work. No wider public utility intervention needed.`;
    } else if (issue.category === "ROAD") {
      prediction = `Standard localized pothole. Will slowly widen due to weathering, but is not an immediate high-hazard zone.`;
      recommendation = `Add to routine low-priority patch list.`;
    } else {
      prediction = `Minimal immediate risk to adjacent households.`;
      recommendation = `Standard scheduled monitoring.`;
    }
  }

  return {
    isPartOfCluster,
    neighborCount,
    severity,
    trendAnalysis,
    prediction,
    recommendation,
  };
}
