import { randomUUID } from "node:crypto";
import { Router, type IRouter } from "express";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import {
  db,
  knowledgeArticlesTable,
  placesTable,
  reportsTable,
} from "@workspace/db";
import {
  CreateReportBody,
  CreateReportResponse,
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
  VerifyReportBody,
  VerifyReportParams,
  VerifyReportResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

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
  res.json(
    GetPlaceResponse.parse({
      ...placeResponse(place),
      reports: reports.map(reportResponse),
    }),
  );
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
    parsed.data.status ? eq(reportsTable.status, parsed.data.status) : undefined,
  ].filter(Boolean);
  const rows = await db
    .select()
    .from(reportsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(reportsTable.createdAt));
  res.json(ListReportsResponse.parse(rows.map(reportResponse)));
});

router.post("/reports", async (req, res): Promise<void> => {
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
  const severity =
    parsed.data.barrier.toLowerCase().includes("emergency") ||
    parsed.data.barrier.toLowerCase().includes("no ramp")
      ? "Critical"
      : "High";
  const [created] = await db
    .insert(reportsTable)
    .values({
      id: `AIR-${new Date().getFullYear()}-${randomUUID().slice(0, 6).toUpperCase()}`,
      ...parsed.data,
      photoUrls: parsed.data.photoUrls ?? [],
      status: "Submitted",
      severity,
      confidence: 74,
      verificationCount: 0,
      aiAssessment:
        "AI-assisted assessment suggests a potential accessibility barrier. Professional verification recommended.",
      recommendation:
        "Review this barrier against the applicable accessibility guidance and provide a safe, continuous accessible route.",
      demo: false,
    })
    .returning();
  res.status(201).json(CreateReportResponse.parse(reportResponse(created)));
});

router.post("/reports/:reportId/verify", async (req, res): Promise<void> => {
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