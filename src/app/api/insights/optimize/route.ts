import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { budget, crews, priority } = body;

    if (!budget || !crews || !priority) {
      return NextResponse.json(
        { success: false, error: "Missing budget, crews, or priority parameters." },
        { status: 400 }
      );
    }

    // Fetch active issues
    const issues = await prisma.issue.findMany({
      where: { status: "OPEN" },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        latitude: true,
        longitude: true,
        address: true,
      },
    });

    if (issues.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          metrics: { budgetSpent: 0, damagesPrevented: 0, safetyRestored: 100 },
          crewRoutes: [],
          backlog: [],
          summary: "No active civic issues to resolve. City resources are on standby.",
        },
      });
    }

    // Run basic geographical clustering first to get hotspots
    const hotspots = runLocalClustering(issues);

    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    let optimizationResult;

    if (apiKey) {
      try {
        optimizationResult = await generateAIOptimization(hotspots, budget, crews, priority, apiKey);
      } catch (err) {
        console.error("Gemini optimization failed, falling back to simulated allocator:", err);
        optimizationResult = runSimulatedOptimization(hotspots, budget, crews, priority);
      }
    } else {
      optimizationResult = runSimulatedOptimization(hotspots, budget, crews, priority);
    }

    return NextResponse.json({
      success: true,
      data: optimizationResult,
    });
  } catch (error) {
    console.error("Municipal Optimizer API error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Reuse geographic clustering from global insights to ensure hotspot alignments
function runLocalClustering(issues: any[]) {
  const hotspots: any[] = [];
  const processedIds = new Set<string>();

  const isNear = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    return Math.sqrt(Math.pow(lat1 - lat2, 2) + Math.pow(lng1 - lng2, 2)) < 0.02;
  };

  const byCategory: Record<string, any[]> = {};
  issues.forEach((issue) => {
    if (!byCategory[issue.category]) byCategory[issue.category] = [];
    byCategory[issue.category].push(issue);
  });

  let counter = 1;
  Object.entries(byCategory).forEach(([category, catIssues]) => {
    for (let i = 0; i < catIssues.length; i++) {
      const base = catIssues[i];
      if (processedIds.has(base.id)) continue;

      const cluster = [base];
      processedIds.add(base.id);

      for (let j = i + 1; j < catIssues.length; j++) {
        const next = catIssues[j];
        if (processedIds.has(next.id)) continue;
        if (isNear(base.latitude, base.longitude, next.latitude, next.longitude)) {
          cluster.push(next);
          processedIds.add(next.id);
        }
      }

      const avgLat = cluster.reduce((sum, x) => sum + x.latitude, 0) / cluster.length;
      const avgLng = cluster.reduce((sum, x) => sum + x.longitude, 0) / cluster.length;

      // Assign approximate repair cost and severity
      let severity: "HIGH" | "MEDIUM" | "LOW" = "MEDIUM";
      let cost = 3000;
      if (category === "WATER" || category === "SAFETY") {
        severity = cluster.length >= 2 ? "HIGH" : "MEDIUM";
        cost = severity === "HIGH" ? 7500 : 4000;
      } else if (category === "ROAD") {
        severity = cluster.length >= 2 ? "HIGH" : "MEDIUM";
        cost = severity === "HIGH" ? 9000 : 3500;
      } else {
        severity = "LOW";
        cost = 1500;
      }

      hotspots.push({
        id: `hotspot-${counter++}`,
        title: `${(base.address || "Area").split(",")[0]} ${category} Patch`,
        category,
        severity,
        cost,
        latitude: avgLat,
        longitude: avgLng,
        issueCount: cluster.length,
      });
    }
  });

  return hotspots;
}

async function generateAIOptimization(
  hotspots: any[],
  budget: number,
  crews: number,
  priority: string,
  apiKey: string
) {
  const prompt = `You are a city logistics and urban repair scheduler AI.
Analyze these community issue hotspots:
${JSON.stringify(hotspots, null, 2)}

User constraints:
- Available Budget: $${budget}
- Available Repair Crews: ${crews}
- Optimization Priority Focus: "${priority}" (health = prioritize WATER/GARBAGE/SAFETY; accidents = prioritize ROAD/SAFETY; balanced = prioritize by overall severity)

Instructions:
1. Resolve as many hotspots as possible without exceeding the budget of $${budget}.
2. Order resolution priority based on the Focus:
   - "health": prioritize WATER, GARBAGE, and SAFETY.
   - "accidents": prioritize ROAD and SAFETY.
   - "balanced": prioritize HIGH severity hotspots first.
3. Assign resolved hotspots to crews (1 to ${crews} crews). Crews can resolve multiple hotspots sequentially. Formulate a crew dispatch schedule.
4. Calculate overall metrics:
   - "budgetSpent": sum of costs of resolved hotspots
   - "damagesPrevented": estimated cost savings (usually 2.5x the repair cost)
   - "safetyRestored": weighted safety restoration score from 0% to 100%.
5. Compile the backlog (unresolved hotspots due to budget).

Return ONLY a raw JSON object matching the following TypeScript schema:
{
  "metrics": {
    "budgetSpent": number,
    "damagesPrevented": number,
    "safetyRestored": number // 0 to 100
  },
  "crewRoutes": Array<{
    "crewId": string; // e.g., crew-1, crew-2
    "crewName": string; // e.g., "Road Patch Team"
    "hotspots": Array<{
      "id": string; // matching hotspot ID
      "title": string;
      "sequence": number; // 1, 2, ...
      "allocatedCost": number;
      "estRepairTimeHours": number;
    }>
  }>,
  "backlog": Array<{
    "id": string;
    "title": string;
    "missingBudget": number;
  }>,
  "summary": string // 2-3 sentences summarizing the optimization plan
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

function runSimulatedOptimization(hotspots: any[], budget: number, crews: number, priority: string) {
  // Sort hotspots by priority criteria
  const sorted = [...hotspots].sort((a, b) => {
    const scoreA = getPriorityScore(a, priority);
    const scoreB = getPriorityScore(b, priority);
    return scoreB - scoreA; // Descending priority
  });

  const resolved: any[] = [];
  const backlog: any[] = [];
  let remainingBudget = budget;

  sorted.forEach((h) => {
    if (h.cost <= remainingBudget) {
      resolved.push(h);
      remainingBudget -= h.cost;
    } else {
      backlog.push({
        id: h.id,
        title: h.title,
        missingBudget: h.cost,
      });
    }
  });

  // Distribute resolved items into crew schedules
  const crewRoutes: any[] = [];
  for (let c = 1; c <= crews; c++) {
    const crewNames = [
      "Alpha Emergency Services",
      "Beta Infrastructure Unit",
      "Gamma Utility Maintenance",
      "Delta Sanitation Force",
      "Epsilon Civil Response",
    ];
    crewRoutes.push({
      crewId: `crew-${c}`,
      crewName: crewNames[c - 1] || `Crew Unit ${c}`,
      hotspots: [],
    });
  }

  resolved.forEach((h, index) => {
    const crewIndex = index % crews;
    const sequence = Math.floor(index / crews) + 1;
    
    crewRoutes[crewIndex].hotspots.push({
      id: h.id,
      title: h.title,
      sequence: sequence,
      allocatedCost: h.cost,
      estRepairTimeHours: h.severity === "HIGH" ? 18 : h.severity === "MEDIUM" ? 10 : 4,
    });
  });

  // Filter out any crews that have no tasks assigned
  const activeCrewRoutes = crewRoutes.filter((c) => c.hotspots.length > 0);

  const budgetSpent = budget - remainingBudget;
  const damagesPrevented = Math.round(budgetSpent * 2.3);

  // Compute safety index restored
  const totalSeverityPoints = hotspots.reduce((sum, h) => sum + (h.severity === "HIGH" ? 3 : h.severity === "MEDIUM" ? 2 : 1), 0);
  const resolvedSeverityPoints = resolved.reduce((sum, h) => sum + (h.severity === "HIGH" ? 3 : h.severity === "MEDIUM" ? 2 : 1), 0);
  const safetyRestored = totalSeverityPoints > 0 ? Math.round((resolvedSeverityPoints / totalSeverityPoints) * 100) : 100;

  const focusDesc = priority === "health" ? "public health and sanitation" : priority === "accidents" ? "commuter safety and roads" : "general severity";
  const summary = `Allocated $${budgetSpent.toLocaleString()} across ${resolved.length} hotspots, focusing on ${focusDesc}. Dispatched ${activeCrewRoutes.length} crew teams to manage local restoration. Simulated safety index increased to ${safetyRestored}%, preventing an estimated $${damagesPrevented.toLocaleString()} in collateral damages.`;

  return {
    metrics: {
      budgetSpent,
      damagesPrevented,
      safetyRestored,
    },
    crewRoutes: activeCrewRoutes,
    backlog,
    summary,
  };
}

function getPriorityScore(h: any, priority: string) {
  let score = 0;
  
  // Base severity weight
  if (h.severity === "HIGH") score += 30;
  else if (h.severity === "MEDIUM") score += 20;
  else score += 10;

  // Add category specific priority weights
  if (priority === "health") {
    if (h.category === "WATER" || h.category === "GARBAGE") score += 50;
    else if (h.category === "SAFETY") score += 30;
  } else if (priority === "accidents") {
    if (h.category === "ROAD") score += 50;
    else if (h.category === "SAFETY") score += 40;
  } else {
    // Balanced: add slightly more weight to high report quantities
    score += h.issueCount * 2;
  }

  return score;
}
