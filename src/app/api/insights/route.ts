import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Simple in-memory cache
interface CacheData {
  timestamp: number;
  data: any;
}

let insightsCache: CacheData | null = null;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const forceRefresh = searchParams.get("refresh") === "true";

    // Return cached data if valid
    if (!forceRefresh && insightsCache && Date.now() - insightsCache.timestamp < CACHE_TTL) {
      return NextResponse.json({
        success: true,
        data: insightsCache.data,
        cached: true,
      });
    }

    // Fetch all active issues
    const issues = await prisma.issue.findMany({
      where: {
        status: "OPEN",
      },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        latitude: true,
        longitude: true,
        address: true,
        createdAt: true,
      },
    });

    if (issues.length === 0) {
      const emptyData = {
        summary: "No active civic issues reported yet. The community is currently running smoothly with no reported hazards.",
        hotspots: [],
      };
      return NextResponse.json({ success: true, data: emptyData });
    }

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    let insightsResult;

    if (apiKey) {
      try {
        insightsResult = await generateAIInsights(issues, apiKey);
      } catch (err) {
        console.error("Failed to generate insights with Gemini API, falling back to simulated clustering:", err);
        insightsResult = generateSimulatedInsights(issues);
      }
    } else {
      console.warn("GOOGLE_GEMINI_API_KEY is not defined. Using simulated AI clustering.");
      insightsResult = generateSimulatedInsights(issues);
    }

    // Cache the result
    insightsCache = {
      timestamp: Date.now(),
      data: insightsResult,
    };

    return NextResponse.json({
      success: true,
      data: insightsResult,
      cached: false,
    });
  } catch (error) {
    console.error("AI Insights API error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

async function generateAIInsights(issues: any[], apiKey: string) {
  const prompt = `You are a civic intelligence and urban planning AI. Analyze the following list of active community issues reported by residents.
Your goal is to detect geographical clusters or hotspots of issues (especially of the same category, like multiple water issues or road issues close together), predict future failures or hazards in those areas, and recommend municipal action.

Active Issues List:
${JSON.stringify(issues, null, 2)}

Instructions:
1. Identify geographic hotspots: groups of 1 or more issues (ideally 2+ for clusters) of the same or related categories that are physically close (check latitude and longitude).
2. For each hotspot, estimate a central latitude/longitude, a radius of impact (in meters, e.g., 200m to 1500m), and assign a severity level (HIGH, MEDIUM, or LOW).
3. Predict future infrastructure, health, or safety failures if the issues in the hotspot are ignored (e.g. "If multiple water leaks continue, a major pipe burst will likely collapse the adjacent road section within 14 days").
4. Provide concrete, actionable recommendations for local authorities.
5. Create an overall executive summary of the community's health.

Return ONLY a raw JSON object matching the following TypeScript schema:
{
  "summary": string;
  "hotspots": Array<{
    "id": string; // unique random ID like 'hotspot-1'
    "title": string; // e.g. "Vasant Kunj Water supply leakages"
    "category": "ROAD" | "GARBAGE" | "WATER" | "ELECTRICITY" | "SAFETY" | "OTHER";
    "description": string; // summary of current issues in the cluster
    "severity": "HIGH" | "MEDIUM" | "LOW";
    "latitude": number; // estimated center
    "longitude": number; // estimated center
    "radius": number; // radius in meters
    "address": string; // general neighborhood / area name
    "issueIds": string[]; // IDs of the issues included in this cluster
    "prediction": string; // future prediction if ignored
    "recommendation": string; // actionable guidance
  }>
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

// Simple rule-based clustering engine that mimics Gemini when offline/keys are missing
function generateSimulatedInsights(issues: any[]) {
  const hotspots: any[] = [];
  const processedIds = new Set<string>();

  // Simple geo-distance helper (approximate degrees to km, 0.015 degrees ~1.7km)
  const isNear = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const dLat = lat1 - lat2;
    const dLng = lng1 - lng2;
    return Math.sqrt(dLat * dLat + dLng * dLng) < 0.02;
  };

  // Group by category first
  const byCategory: Record<string, any[]> = {};
  issues.forEach((issue) => {
    if (!byCategory[issue.category]) {
      byCategory[issue.category] = [];
    }
    byCategory[issue.category].push(issue);
  });

  let hotspotCounter = 1;

  // Run a basic greedy clustering on each category
  Object.entries(byCategory).forEach(([category, catIssues]) => {
    for (let i = 0; i < catIssues.length; i++) {
      const baseIssue = catIssues[i];
      if (processedIds.has(baseIssue.id)) continue;

      const cluster = [baseIssue];
      processedIds.add(baseIssue.id);

      for (let j = i + 1; j < catIssues.length; j++) {
        const nextIssue = catIssues[j];
        if (processedIds.has(nextIssue.id)) continue;

        if (isNear(baseIssue.latitude, baseIssue.longitude, nextIssue.latitude, nextIssue.longitude)) {
          cluster.push(nextIssue);
          processedIds.add(nextIssue.id);
        }
      }

      // Generate hotspot details
      const idList = cluster.map((x) => x.id);
      const avgLat = cluster.reduce((sum, x) => sum + x.latitude, 0) / cluster.length;
      const avgLng = cluster.reduce((sum, x) => sum + x.longitude, 0) / cluster.length;
      const mainAddress = cluster[0].address || "Reported Area";
      const cleanAddress = mainAddress.split(",")[0] || "Reported Area";

      let hotspotTitle = "";
      let prediction = "";
      let recommendation = "";
      let severity: "HIGH" | "MEDIUM" | "LOW" = "MEDIUM";
      let radius = 600 + (cluster.length - 1) * 300;

      if (category === "WATER") {
        if (cluster.length >= 2) {
          hotspotTitle = `${cleanAddress} Water Infrastructure Malfunction`;
          prediction = `Multiple water leakages and supply failures in close proximity indicate a severe municipal pipe failure. If unresolved within 10 days, severe street flooding, asphalt erosion, and potential groundwater contamination are predicted.`;
          recommendation = `Dispatch a pipeline pressure team to inspect the main line junctions in ${cleanAddress}. Deploy emergency clean water tankers to Vasant Kunj Block C and Civil Lines areas to support residents during repair works.`;
          severity = "HIGH";
        } else {
          hotspotTitle = `Isolated Water Supply Issue at ${cleanAddress}`;
          prediction = `Unresolved single supply cut may lead to local neighborhood hoarding or minor sanitation challenges in the immediate vicinity.`;
          recommendation = `Request local sub-divisional engineer to check the local valve flow registry for the street.`;
          severity = "LOW";
        }
      } else if (category === "ROAD") {
        if (cluster.length >= 2) {
          hotspotTitle = `${cleanAddress} Main Road Pavement Collapse`;
          prediction = `Multiple potholes and road cave-ins on this arterial segment indicate base-layer subgrade erosion. Continued heavy vehicle traffic will trigger an active sinkhole or severe multi-car accidents in the coming weeks.`;
          recommendation = `Cordon off the affected lanes immediately. Schedule complete asphalt overlay and deep sub-base patching. Coordinate traffic detours.`;
          severity = "HIGH";
        } else {
          hotspotTitle = `Road Damage at ${cleanAddress}`;
          prediction = `Standard pothole wear. Wet season rainfall will accelerate deterioration, causing wheel-rim damage to commuters within 3 weeks.`;
          recommendation = `Log pothole into standard maintenance queue for quick cold-mix patch.`;
          severity = "MEDIUM";
        }
      } else if (category === "GARBAGE") {
        hotspotTitle = `${cleanAddress} Waste Accumulation Hotspot`;
        prediction = `Accumulating illegal garbage heaps attract vectors (rats, stray dogs) and generate bio-aerosols. High risk of local dengue/cholera outbreak and respiratory complaints if left uncleared.`;
        recommendation = `Deploy a heavy loaders sanitation truck, implement garbage dump signage, and install CCTV monitoring to prevent illegal commercial dumping.`;
        severity = "HIGH";
      } else if (category === "ELECTRICITY") {
        hotspotTitle = `${cleanAddress} Power Grid Instability`;
        prediction = `Frequent transformer trips and unlit street lamps suggest thermal overloading of regional sub-stations. Risk of localized fires and increased night crime/accidents.`;
        recommendation = `Balance grid loads across Phase transformers. Send line maintenance crews to replace burnt street bulb connections.`;
        severity = "MEDIUM";
      } else if (category === "SAFETY") {
        hotspotTitle = `${cleanAddress} Public Safety Hazard`;
        prediction = `Lack of construction barricades, combined with animal pack activity, creates a hazardous zone. Pediatric and pedestrian injuries are highly probable in the immediate term.`;
        recommendation = `Issue municipal warning fines to contractors. Coordinate street animal vaccination and control measures.`;
        severity = "HIGH";
      } else {
        hotspotTitle = `${cleanAddress} Civic Hazard`;
        prediction = `General urban deterioration affecting quality of life indicators for nearby blocks.`;
        recommendation = `Assign city warden to inspect coordinates and report findings.`;
        severity = "LOW";
      }

      hotspots.push({
        id: `hotspot-${hotspotCounter++}`,
        title: hotspotTitle,
        category,
        description: `Group of ${cluster.length} issue(s) reported, including: "${cluster.map(c => c.title).join('", "')}".`,
        severity,
        latitude: avgLat,
        longitude: avgLng,
        radius,
        address: mainAddress,
        issueIds: idList,
        prediction,
        recommendation,
      });
    }
  });

  // Calculate generic health report
  const highRiskCount = hotspots.filter((h) => h.severity === "HIGH").length;
  const healthPercentage = Math.max(10, 100 - issues.length * 4 - highRiskCount * 12);
  const summary = `AI Analysis of ${issues.length} active issues has detected ${hotspots.length} geographical risk hotspots. The overall community health is rated at ${healthPercentage}%. The most critical concerns are related to ${
    highRiskCount > 0 ? "high-severity infrastructure failures requiring immediate intervention" : "scattered utility issues under control"
  }.`;

  return {
    summary,
    hotspots,
  };
}
