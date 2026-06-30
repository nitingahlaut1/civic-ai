const GEMINI_API_KEY = process.env.GOOGLE_GEMINI_API_KEY;

interface GeminiValidationResult {
  resolved: boolean;
  reason: string;
}

async function urlToBase64(url: string): Promise<{ data: string; mimeType: string } | null> {
  try {
    if (url.startsWith("/uploads/")) {
      const fs = require("fs");
      const path = require("path");
      const filePath = path.join(process.cwd(), "public", url);
      
      if (fs.existsSync(filePath)) {
        const buffer = fs.readFileSync(filePath);
        const data = buffer.toString("base64");
        const ext = path.extname(url).toLowerCase();
        let mimeType = "image/jpeg";
        if (ext === ".png") mimeType = "image/png";
        else if (ext === ".webp") mimeType = "image/webp";
        else if (ext === ".gif") mimeType = "image/gif";
        return { data, mimeType };
      }
    }

    let fetchUrl = url;
    if (url.startsWith("/")) {
      const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
      fetchUrl = `${baseUrl}${url}`;
    }

    const res = await fetch(fetchUrl);
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    const data = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = res.headers.get("content-type") || "image/jpeg";
    return { data, mimeType };
  } catch (error) {
    console.error(`Failed to convert URL to base64: ${url}`, error);
    return null;
  }
}

export async function verifyIssueResolution(
  title: string,
  description: string,
  originalImageUrl: string | null,
  resolvedImageUrl: string,
  resolutionDescription: string
): Promise<GeminiValidationResult> {
  if (!GEMINI_API_KEY) {
    console.warn("GOOGLE_GEMINI_API_KEY is not defined. Simulating auto-approval.");
    return {
      resolved: true,
      reason: "[Simulated] The resolution image shows that the issue has been successfully resolved.",
    };
  }

  try {
    const parts: any[] = [];

    // Add main text instructions
    let prompt = `You are a civic supervisor AI. Verify if a reported community issue has been resolved/fixed by comparing the reported details, the user's description of the fix, and the resolution photo.

Reported Issue Title: ${title}
Reported Issue Description: ${description}

User's Fix Description: ${resolutionDescription}

We are uploading the resolution photo.`;

    if (originalImageUrl) {
      prompt += `\nWe are also uploading the original photo of the issue for comparison.`;
    }

    prompt += `\n\nAnalyze the uploaded image(s) and check if the fix described by the user ("${resolutionDescription}") has actually been achieved and the original issue has been resolved/fixed/cleaned up.
Respond with a JSON object containing two fields:
- "resolved": boolean (true if the issue is clearly resolved/fixed/cleaned up, false otherwise)
- "reason": string (a 1-2 sentence friendly summary of what you see and your decision, e.g. "The garbage pile has been completely cleared and the road is clean" or "The pothole is still visible and has not been filled").

Only return the raw JSON object, without any markdown backticks or extra formatting.`;

    parts.push({ text: prompt });

    // Download and attach resolution image
    const resolvedImg = await urlToBase64(resolvedImageUrl);
    if (resolvedImg) {
      parts.push({
        inlineData: {
          mimeType: resolvedImg.mimeType,
          data: resolvedImg.data,
        },
      });
    } else {
      return {
        resolved: false,
        reason: "Failed to download and verify the resolution image.",
      };
    }

    // Download and attach original image if available
    if (originalImageUrl) {
      const originalImg = await urlToBase64(originalImageUrl);
      if (originalImg) {
        parts.push({
          inlineData: {
            mimeType: originalImg.mimeType,
            data: originalImg.data,
          },
        });
      }
    }

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: parts,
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

    // Parse the JSON response from Gemini
    const result: GeminiValidationResult = JSON.parse(textResponse.trim());
    return result;
  } catch (error) {
    console.error("Gemini validation error:", error);
    // Fallback if API fails or parsing fails
    return {
      resolved: false,
      reason: "AI validation failed due to an API error. Please try again.",
    };
  }
}
