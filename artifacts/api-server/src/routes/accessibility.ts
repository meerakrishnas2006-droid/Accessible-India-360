import { randomUUID } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { clerkClient, getAuth } from "@clerk/express";
import { Router, type IRouter, type Request, type Response } from "express";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import {
  db,
  accessibilityReportsTable,
  knowledgeArticlesTable,
  placesTable,
  reportsTable,
  type AccessibilityChecklist,
  type AccessibilityDimension,
} from "@workspace/db";
import {
  CreatePlaceBody,
  CreatePlaceResponse,
  CreateReportBody,
  CreateReportResponse,
  CreateAccessibilityReportBody,
  CreateAccessibilityReportResponse,
  GetDashboardSummaryResponse,
  GetPlaceParams,
  GetPlaceResponse,
  GetRecentActivityResponse,
  ListKnowledgeBaseQueryParams,
  ListKnowledgeBaseResponse,
  ListPlacesQueryParams,
  ListPlacesResponse,
  ListReportsQueryParams,
  ListReportsResponse,
  ListAccessibilityReportsQueryParams,
  ListAccessibilityReportsResponse,
  ReverseGeocodeQueryParams,
  ReverseGeocodeResponse,
  SearchGeocodingQueryParams,
  SearchGeocodingResponse,
  VerifyReportBody,
  VerifyReportParams,
  VerifyReportResponse,
  VerifyAccessibilityReportBody,
  VerifyAccessibilityReportParams,
  VerifyAccessibilityReportResponse,
} from "@workspace/api-zod";
import { ObjectStorageService } from "../lib/objectStorage";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

async function getReporterName(req: Request, res: Response): Promise<string | null> {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Sign in is required to report or verify." });
    return null;
  }

  const user = await clerkClient.users.getUser(userId);
  const profileName = [user.firstName, user.lastName]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(" ");
  return profileName || user.username?.trim() || "MoveOn member";
}

const geminiApiKey = process.env.GEMINI_API_KEY;
const gemini = geminiApiKey
  ? new GoogleGenAI({ apiKey: geminiApiKey })
  : null;

type NominatimAddress = {
  house_number?: string;
  road?: string;
  pedestrian?: string;
  neighbourhood?: string;
  suburb?: string;
  village?: string;
  town?: string;
  city?: string;
  county?: string;
  state?: string;
};

type NominatimItem = {
  place_id: number;
  name?: string;
  display_name: string;
  lat: string;
  lon: string;
  address?: NominatimAddress;
};

const nominatimCache = new Map<string, { expiresAt: number; value: unknown }>();
let nominatimQueue: Promise<unknown> = Promise.resolve();
let lastNominatimRequestAt = 0;

function toGeocodingResult(item: NominatimItem) {
  const addressParts = [
    item.address?.house_number,
    item.address?.road ?? item.address?.pedestrian,
    item.address?.neighbourhood,
    item.address?.suburb,
  ].filter(Boolean);
  const locality =
    item.address?.neighbourhood ??
    item.address?.suburb ??
    item.address?.village ??
    item.address?.town ??
    item.address?.city ??
    item.address?.county ??
    "";
  const city =
    item.address?.city ??
    item.address?.town ??
    item.address?.village ??
    item.address?.county ??
    locality;

  return {
    id: String(item.place_id),
    name: item.name?.trim() || item.display_name.split(",")[0] || "Unnamed place",
    address: addressParts.join(", ") || item.display_name,
    locality,
    city,
    state: item.address?.state ?? "",
    latitude: Number(item.lat),
    longitude: Number(item.lon),
  };
}

async function fetchNominatim(url: string): Promise<unknown> {
  const cached = nominatimCache.get(url);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const request = nominatimQueue.then(async () => {
    const waitMs = Math.max(0, 1_050 - (Date.now() - lastNominatimRequestAt));
    if (waitMs) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    lastNominatimRequestAt = Date.now();
    const response = await fetch(url, {
      headers: {
        "User-Agent": "AccessibleIndia360/1.0 (India accessibility reporting application)",
        "Accept-Language": "en",
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`OpenStreetMap geocoding returned ${response.status}`);
    }
    const value: unknown = await response.json();
    nominatimCache.set(url, { expiresAt: Date.now() + 5 * 60_000, value });
    if (nominatimCache.size > 500) {
      const oldestKey = nominatimCache.keys().next().value;
      if (oldestKey) nominatimCache.delete(oldestKey);
    }
    return value;
  });
  nominatimQueue = request.then(
    () => undefined,
    () => undefined,
  );
  return request;
}

async function imagePartFromObjectPath(photoUrl?: string) {
  if (!photoUrl?.startsWith("/api/storage/objects/")) return undefined;
  try {
    const objectPath = photoUrl.slice("/api/storage".length);
    const file = await objectStorageService.getObjectEntityFile(objectPath);
    const [metadata] = await file.getMetadata();
    const contentType = String(metadata.contentType ?? "");
    const size = Number(metadata.size ?? 0);
    if (
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(contentType) ||
      size > 10 * 1024 * 1024
    ) {
      return undefined;
    }
    const [bytes] = await file.download();
    return {
      inlineData: {
        data: bytes.toString("base64"),
        mimeType: contentType,
      },
    };
  } catch {
    return undefined;
  }
}

async function assessReport(
  report: {
    barrier: string;
    description: string;
    category: string;
    affectedGroups: string[];
    photoUrls?: string[];
  },
  logFallback: (error?: unknown) => void,
): Promise<{
  severity: "Critical" | "High" | "Medium" | "Low";
  confidence: number;
  aiAssessment: string;
  recommendation: string;
}> {
  const fallback = {
    severity: "Medium" as const,
    confidence: 65,
    aiAssessment:
      "Review the reported barrier against the Rights of Persons with Disabilities Act, 2016 and applicable accessibility standards. This automated note is not a legal determination; professional verification is recommended.",
    recommendation:
      "Have a qualified accessibility professional inspect the site, document measurements, and specify a compliant, continuous accessible route.",
  };
  if (!gemini) {
    logFallback();
    return fallback;
  }

  try {
    const photoPart = await imagePartFromObjectPath(report.photoUrls?.[0]);
    const prompt = [
      "Assess this user-submitted accessibility barrier report for triage.",
      "Return only JSON with severity (Critical, High, Medium, or Low), confidence (integer 65-95), aiAssessment (exactly two sentences mentioning RPwD Act 2016 standards without claiming legal certification), and recommendation (one actionable engineering or architectural fix).",
      "Do not infer details that are not in the report or image. If evidence is unclear, use lower confidence and say professional verification is needed.",
      `Barrier title: ${report.barrier}`,
      `Category: ${report.category}`,
      `Affected groups: ${report.affectedGroups.join(", ")}`,
      `Description: ${report.description}`,
      photoPart
        ? "An uploaded image is attached; assess only visible evidence."
        : report.photoUrls?.[0]
          ? `Photo reference URL: ${report.photoUrls[0]} (the image itself was not available for direct inspection).`
          : "No photo was supplied.",
    ].join("\n");
    const response = await gemini.models.generateContent({
      model: "gemini-3.8-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            ...(photoPart ? [photoPart] : []),
          ],
        },
      ],
      config: { responseMimeType: "application/json" },
    });
    const parsed = JSON.parse(response.text ?? "") as Record<string, unknown>;
    const validSeverity = ["Critical", "High", "Medium", "Low"].includes(
      String(parsed.severity),
    );
    const confidence = Number(parsed.confidence);
    if (
      !validSeverity ||
      !Number.isInteger(confidence) ||
      confidence < 65 ||
      confidence > 95 ||
      typeof parsed.aiAssessment !== "string" ||
      typeof parsed.recommendation !== "string"
    ) {
      logFallback(new Error("Gemini returned an invalid assessment payload"));
      return fallback;
    }
    return {
      severity: parsed.severity as typeof fallback.severity,
      confidence,
      aiAssessment: parsed.aiAssessment.slice(0, 1_000),
      recommendation: parsed.recommendation.slice(0, 1_000),
    };
  } catch (error) {
    logFallback(error);
    return fallback;
  }
}

const scores = (value: unknown) =>
  value as {
    mobility: number;
    visual: number;
    hearing: number;
    cognitive: number;
    communication: number;
  };

const observations = (value: unknown) =>
  value as Array<{
    category: string;
    label: string;
    state: string;
    detail: string;
    updatedAt?: string;
  }>;

function placeResponse(place: typeof placesTable.$inferSelect) {
  return {
    ...place,
    latitude: Number(place.latitude),
    longitude: Number(place.longitude),
    scores: scores(place.scores),
    observations: observations(place.observations),
    lastVerified: place.lastVerified.toISOString(),
  };
}

function reportResponse(report: typeof reportsTable.$inferSelect) {
  return {
    ...report,
    createdAt: report.createdAt.toISOString(),
  };
}

const accessDimensions: AccessibilityDimension[] = [
  "mobility",
  "visual",
  "hearing",
  "cognitive",
  "communication",
];
const accessCheckValue: Record<string, number> = {
  accessible: 100,
  partial: 50,
  inaccessible: 0,
};

function scoreChecklist(checklist: AccessibilityChecklist) {
  const result = {} as Record<AccessibilityDimension, number>;
  for (const dimension of accessDimensions) {
    const applicable = checklist[dimension].filter((answer) => answer !== "not-applicable");
    if (!applicable.length) return null;
    result[dimension] = Math.round(
      applicable.reduce((sum, answer) => sum + accessCheckValue[answer], 0) /
        applicable.length,
    );
  }
  return result;
}

function accessibilityReportResponse(
  report: typeof accessibilityReportsTable.$inferSelect,
) {
  return {
    ...report,
    createdAt: report.createdAt.toISOString(),
  };
}

async function recalculatePlaceAccessibility(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  placeId: string,
) {
  const verifiedReports = await tx
    .select()
    .from(accessibilityReportsTable)
    .where(
      and(
        eq(accessibilityReportsTable.placeId, placeId),
        eq(accessibilityReportsTable.status, "Community Verified"),
      ),
    );
  const scores = {} as Record<AccessibilityDimension, number>;
  for (const dimension of accessDimensions) {
    const answers = verifiedReports.flatMap((report) =>
      report.checklist[dimension]
        .filter((answer) => answer !== "not-applicable")
        .map((answer) => accessCheckValue[answer]),
    );
    scores[dimension] = answers.length
      ? Math.round(answers.reduce((sum, score) => sum + score, 0) / answers.length)
      : 0;
  }
  const hasVerifiedEvidence = verifiedReports.length > 0;
  const isAccessible =
    hasVerifiedEvidence &&
    accessDimensions.every((dimension) => scores[dimension] >= 75);
  const isInaccessible =
    hasVerifiedEvidence &&
    accessDimensions.every((dimension) => scores[dimension] <= 40);
  await tx
    .update(placesTable)
    .set({
      scores,
      status: !hasVerifiedEvidence
        ? "Unverified"
        : isAccessible
          ? "Accessible"
          : isInaccessible
            ? "Inaccessible"
            : "Partial",
      verificationLabel: hasVerifiedEvidence
        ? "Community Verified"
        : "Awaiting community verification",
      lastVerified: new Date(),
    })
    .where(eq(placesTable.id, placeId));
}

router.get("/places", async (req, res): Promise<void> => {
  const parsed = ListPlacesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { q, status, category, locality } = parsed.data;
  const conditions = [
    q
      ? or(
          ilike(placesTable.name, `%${q}%`),
          ilike(placesTable.address, `%${q}%`),
          ilike(placesTable.locality, `%${q}%`),
        )
      : undefined,
    status ? eq(placesTable.status, status) : undefined,
    category ? eq(placesTable.category, category) : undefined,
    locality ? ilike(placesTable.locality, `%${locality}%`) : undefined,
  ].filter(Boolean);

  const rows = await db
    .select()
    .from(placesTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(placesTable.lastVerified));

  res.json(ListPlacesResponse.parse(rows.map(placeResponse)));
});

router.post("/places", async (req, res): Promise<void> => {
  if (!(await getReporterName(req, res))) return;
  const parsed = CreatePlaceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [place] = await db
    .insert(placesTable)
    .values({
      id: `place-${randomUUID()}`,
      ...parsed.data,
      latitude: String(parsed.data.latitude),
      longitude: String(parsed.data.longitude),
      status: "Unverified",
      scores: {
        mobility: 0,
        visual: 0,
        hearing: 0,
        cognitive: 0,
        communication: 0,
      },
      features: [],
      observations: [],
      recommendation: null,
      verificationLabel: "Awaiting community verification",
      lastVerified: new Date(),
      demo: false,
    })
    .returning();
  res.status(201).json(CreatePlaceResponse.parse(placeResponse(place)));
});

router.get("/geocoding/search", async (req, res): Promise<void> => {
  const parsed = SearchGeocodingQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("q", parsed.data.q);
    url.searchParams.set("countrycodes", "in");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "5");
    const results = await fetchNominatim(url.toString());
    const mapped = Array.isArray(results)
      ? results
          .map((item) => toGeocodingResult(item as NominatimItem))
          .filter(
            (item) =>
              Number.isFinite(item.latitude) &&
              Number.isFinite(item.longitude),
          )
      : [];
    res.json(SearchGeocodingResponse.parse(mapped));
  } catch (error) {
    req.log.warn({ err: error }, "OpenStreetMap place search failed");
    res.status(502).json({ error: "Location search is temporarily unavailable" });
  }
});

router.get("/geocoding/reverse", async (req, res): Promise<void> => {
  const parsed = ReverseGeocodeQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("lat", String(parsed.data.latitude));
    url.searchParams.set("lon", String(parsed.data.longitude));
    const result = await fetchNominatim(url.toString());
    if (!result || typeof result !== "object" || !("place_id" in result)) {
      res.status(404).json({ error: "No address found for these coordinates" });
      return;
    }
    res.json(
      ReverseGeocodeResponse.parse(
        toGeocodingResult(result as NominatimItem),
      ),
    );
  } catch (error) {
    req.log.warn({ err: error }, "OpenStreetMap reverse geocoding failed");
    res.status(502).json({ error: "Address lookup is temporarily unavailable" });
  }
});

router.get("/places/:placeId", async (req, res): Promise<void> => {
  const parsed = GetPlaceParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [place] = await db
    .select()
    .from(placesTable)
    .where(eq(placesTable.id, parsed.data.placeId));
  if (!place) {
    res.status(404).json({ error: "Place not found" });
    return;
  }
  const reports = await db
    .select()
    .from(reportsTable)
    .where(eq(reportsTable.placeId, place.id))
    .orderBy(desc(reportsTable.createdAt));
  const accessibilityReports = await db
    .select()
    .from(accessibilityReportsTable)
    .where(eq(accessibilityReportsTable.placeId, place.id))
    .orderBy(desc(accessibilityReportsTable.createdAt));
  res.json(
    GetPlaceResponse.parse({
      ...placeResponse(place),
      reports: reports.map(reportResponse),
      accessibilityReports: accessibilityReports.map(accessibilityReportResponse),
      accessibilityReportCounts: {
        submitted: accessibilityReports.filter((report) => report.status === "Submitted").length,
        verified: accessibilityReports.filter((report) => report.status === "Community Verified").length,
        underReview: accessibilityReports.filter((report) => report.status === "Under Review").length,
      },
    }),
  );
});

router.get("/accessibility-reports", async (req, res): Promise<void> => {
  const parsed = ListAccessibilityReportsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const status = parsed.data.status?.toLowerCase();
  const conditions = [
    parsed.data.placeId
      ? eq(accessibilityReportsTable.placeId, parsed.data.placeId)
      : undefined,
    status === "pending"
      ? eq(accessibilityReportsTable.status, "Submitted")
      : parsed.data.status
        ? eq(accessibilityReportsTable.status, parsed.data.status)
        : undefined,
  ].filter(Boolean);
  const rows = await db
    .select()
    .from(accessibilityReportsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(accessibilityReportsTable.createdAt));
  res.json(ListAccessibilityReportsResponse.parse(rows.map(accessibilityReportResponse)));
});

router.post("/accessibility-reports", async (req, res): Promise<void> => {
  const reporterName = await getReporterName(req, res);
  if (!reporterName) return;
  const parsed = CreateAccessibilityReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const scores = scoreChecklist(parsed.data.checklist);
  if (!scores) {
    res.status(400).json({ error: "Each access area needs at least one applicable checklist answer." });
    return;
  }
  const [place] = await db
    .select({ id: placesTable.id, name: placesTable.name })
    .from(placesTable)
    .where(eq(placesTable.id, parsed.data.placeId));
  if (!place) {
    res.status(404).json({ error: "Place not found" });
    return;
  }
  const [created] = await db
    .insert(accessibilityReportsTable)
    .values({
      id: `ACCESS-${new Date().getFullYear()}-${randomUUID().slice(0, 6).toUpperCase()}`,
      ...parsed.data,
      reporterName,
      scores,
      photoUrls: parsed.data.photoUrls ?? [],
      status: "Submitted",
      verificationCount: 0,
      demo: false,
    })
    .returning();
  res.status(201).json(CreateAccessibilityReportResponse.parse(accessibilityReportResponse(created)));
});

router.post("/accessibility-reports/:reportId/verify", async (req, res): Promise<void> => {
  if (!(await getReporterName(req, res))) return;
  const params = VerifyAccessibilityReportParams.safeParse(req.params);
  const body = VerifyAccessibilityReportBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid accessibility report verification" });
    return;
  }
  const [existing] = await db
    .select()
    .from(accessibilityReportsTable)
    .where(eq(accessibilityReportsTable.id, params.data.reportId));
  if (!existing) {
    res.status(404).json({ error: "Accessibility report not found" });
    return;
  }
  const nextStatus =
    body.data.action === "confirm-accessibility"
      ? "Community Verified"
      : "Under Review";
  const updated = await db.transaction(async (tx) => {
    const [report] = await tx
      .update(accessibilityReportsTable)
      .set({
        status: nextStatus,
        verificationCount: sql`${accessibilityReportsTable.verificationCount} + 1`,
      })
      .where(eq(accessibilityReportsTable.id, params.data.reportId))
      .returning();
    if (
      body.data.action === "confirm-accessibility" ||
      existing.status === "Community Verified"
    ) {
      await recalculatePlaceAccessibility(tx, existing.placeId);
    }
    return report;
  });
  res.json(VerifyAccessibilityReportResponse.parse(accessibilityReportResponse(updated)));
});

router.get("/reports", async (req, res): Promise<void> => {
  const parsed = ListReportsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const conditions = [
    parsed.data.placeId
      ? eq(reportsTable.placeId, parsed.data.placeId)
      : undefined,
    parsed.data.status?.toLowerCase() === "pending"
      ? or(
          eq(reportsTable.status, "pending"),
          eq(reportsTable.status, "Submitted"),
        )
      : parsed.data.status
        ? eq(reportsTable.status, parsed.data.status)
        : undefined,
  ].filter(Boolean);
  const rows = await db
    .select()
    .from(reportsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(reportsTable.createdAt));
  res.json(ListReportsResponse.parse(rows.map(reportResponse)));
});

router.post("/reports", async (req, res): Promise<void> => {
  const reporterName = await getReporterName(req, res);
  if (!reporterName) return;
  const parsed = CreateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const placeExists = await db
    .select({ id: placesTable.id })
    .from(placesTable)
    .where(eq(placesTable.id, parsed.data.placeId));
  if (!placeExists.length) {
    res.status(400).json({ error: "Choose a mapped place" });
    return;
  }
  const assessment = await assessReport(parsed.data, (error) =>
    req.log.warn(
      error ? { err: error } : {},
      "Gemini unavailable; using safe report assessment defaults",
    ),
  );
  const [created] = await db
    .insert(reportsTable)
    .values({
      id: `AIR-${new Date().getFullYear()}-${randomUUID().slice(0, 6).toUpperCase()}`,
      ...parsed.data,
      reporterName,
      photoUrls: parsed.data.photoUrls ?? [],
      status: "Submitted",
      severity: assessment.severity,
      confidence: assessment.confidence,
      verificationCount: 0,
      aiAssessment: assessment.aiAssessment,
      recommendation: assessment.recommendation,
      demo: false,
    })
    .returning();
  res.status(201).json(CreateReportResponse.parse(reportResponse(created)));
});

router.post("/reports/:reportId/verify", async (req, res): Promise<void> => {
  if (!(await getReporterName(req, res))) return;
  const params = VerifyReportParams.safeParse(req.params);
  const body = VerifyReportBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid verification" });
    return;
  }
  const nextStatus =
    body.data.action === "barrier-resolved"
      ? "Community Reverified"
      : body.data.action === "outdated"
        ? "Under Review"
        : "Community Verified";
  const [updated] = await db
    .update(reportsTable)
    .set({
      status: nextStatus,
      verificationCount: sql`${reportsTable.verificationCount} + 1`,
      confidence: sql`least(98, ${reportsTable.confidence} + 6)`,
    })
    .where(eq(reportsTable.id, params.data.reportId))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  res.json(VerifyReportResponse.parse(reportResponse(updated)));
});

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const places = await db.select().from(placesTable);
  const reports = await db.select().from(reportsTable);
  const wardGroups = new Map<string, typeof places>();
  places.forEach((place) => {
    const existing = wardGroups.get(place.locality) ?? [];
    existing.push(place);
    wardGroups.set(place.locality, existing);
  });
  const wards = Array.from(wardGroups.entries()).map(([name, values]) => ({
    name,
    places: values.length,
    score: Math.round(
      values.reduce((total, value) => total + scores(value.scores).mobility, 0) /
        values.length,
    ),
  }));
  res.json(
    GetDashboardSummaryResponse.parse({
      totalPlaces: places.length,
      accessiblePlaces: places.filter((place) => place.status === "Accessible")
        .length,
      partialPlaces: places.filter((place) => place.status === "Partial").length,
      unresolvedBarriers: reports.filter(
        (report) => !report.status.includes("Resolved"),
      ).length,
      resolvedBarriers: reports.filter((report) =>
        report.status.includes("Resolved"),
      ).length,
      activeContributors: 128,
      wards,
    }),
  );
});

router.get("/activity", async (_req, res): Promise<void> => {
  const reports = await db
    .select()
    .from(reportsTable)
    .orderBy(desc(reportsTable.createdAt))
    .limit(8);
  res.json(
    GetRecentActivityResponse.parse(
      reports.map((report) => ({
        id: report.id,
        title: `${report.category}: ${report.barrier}`,
        detail: `${report.placeName} · ${report.status}`,
        timestamp: report.createdAt.toISOString(),
        type: report.status,
      })),
    ),
  );
});

router.get("/knowledge-base", async (req, res): Promise<void> => {
  const parsed = ListKnowledgeBaseQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const rows = await db
    .select()
    .from(knowledgeArticlesTable)
    .where(
      parsed.data.q
        ? or(
            ilike(knowledgeArticlesTable.title, `%${parsed.data.q}%`),
            ilike(knowledgeArticlesTable.summary, `%${parsed.data.q}%`),
          )
        : undefined,
    );
  res.json(ListKnowledgeBaseResponse.parse(rows));
});

export default router;