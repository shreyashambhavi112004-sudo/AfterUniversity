import Job from "../models/Jobs.js";
import type { IJob } from "../models/Jobs.js";

// In-memory cache to prevent duplicate imports during same session
const importedHashes: Set<string> = new Set();

/**
 * Hash function for deduping jobs by title + company + URL
 */
const createJobHash = (title: string, company: string, url?: string): string => {
  const cleanTitle = title.trim().toLowerCase();
  const cleanCompany = company.trim().toLowerCase();
  const cleanUrl = url?.trim().toLowerCase() || "";
  return `${cleanTitle}|${cleanCompany}|${cleanUrl}`;
};

/**
 * Normalize job fields from external source
 */
const normalizeJobFields = (raw: any): Partial<IJob> => ({
  title: raw.title || raw.name || "Untitled Position",
  company: raw.company || raw.employer || "Unknown Company",
  location: raw.location || raw.locationType || "Not specified",
  description: raw.description || raw.descriptionHtml || raw.summary || "",
  salary: raw.salary || raw.payRate || raw.compensation,
  skills:
    raw.skills ||
    raw.technologies ||
    raw.qualifications
      ?.split(",")
      .map((s: string) => s.trim())
      .filter(Boolean),
  source: "scraped",
  sourceName: raw.sourceName || raw.platform || "Unknown Source",
  externalUrl: raw.url || raw.link || raw.applyUrl,
  offersSponsorship: raw.offersSponsorship || raw.sponsorship || false,
  sponsorshipLikelihood: raw.sponsorshipLikelihood
    ? raw.sponsorshipLikelihood
    : "low",
  type: "external",
});

export interface IImportJob {
  title: string;
  company: string;
  location: string;
  description: string;
  type?: "internal" | "external";
  source: "manual" | "scraped";
  sourceName?: string;
  externalUrl?: string;
  offersSponsorship?: boolean;
  sponsorshipLikelihood?: "low" | "medium" | "high";
  expiresAt?: Date;
}

/**
 * Import a single job - returns true if imported, false if duplicate
 */
const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const importJob = async (
  jobData: IImportJob,
  adminUserId: string
): Promise<{
  success: boolean;
  job?: any;
  isDuplicate: boolean;
  reason?: string;
}> => {
  try {
    // Create hash for deduping
    const hash = createJobHash(
      jobData.title,
      jobData.company,
      jobData.externalUrl
    );

    // Check if already imported in this session
    if (importedHashes.has(hash)) {
      return {
        success: false,
        isDuplicate: true,
        reason: "Job already imported in this session",
      };
    }

    // Check database for existing job with same title + company + URL
    const existingJob = await Job.findOne({
      title: new RegExp(`^${escapeRegex(jobData.title.trim())}$`, "i"),
      company: new RegExp(`^${escapeRegex(jobData.company.trim())}$`, "i"),
      ...(jobData.externalUrl && { externalUrl: jobData.externalUrl }),
    }).lean();

    if (existingJob) {
      importedHashes.add(hash);
      return {
        success: false,
        isDuplicate: true,
        reason: "Job already exists in database",
        job: existingJob,
      };
    }

    // Normalize and create the job
    const normalized = normalizeJobFields({
      ...jobData,
      title: jobData.title,
      company: jobData.company,
    }) as IJob;

    const job = await Job.create({
      ...normalized,
      createdBy: adminUserId, // Job model requires createdBy
      employerStatus: "approved", // Admin-created/scraped jobs auto-approved
      moderationStatus: "approved",
    });

    importedHashes.add(hash);

    return {
      success: true,
      job,
      isDuplicate: false,
    };
  } catch (error: any) {
    console.error("Import job error:", error);
    return {
      success: false,
      isDuplicate: false,
      reason: error.message,
    };
  }
};

/**
 * Placeholder scraper function - TODO: replace with real scraper
 * Sample JSON payload structure for testing
 */
export const placeholderScraper = (): IImportJob[] => {
  return [
    {
      title: "Software Engineering Intern",
      company: "TechStart Ltd.",
      location: "London, UK",
      description:
        "Paid internship for computer science students. Work on exciting projects.",
      type: "external",
      source: "scraped",
      sourceName: "Test Scraper",
      externalUrl: "https://example.com/intern-positions",
      offersSponsorship: true,
      sponsorshipLikelihood: "medium",
    },
    {
      title: "Data Analyst Co-op",
      company: "DataCo Industries",
      location: "Manchester, UK",
      description:
        "12-month co-op program analyzing business data.",
      type: "external",
      source: "scraped",
      sourceName: "Test Scraper",
      externalUrl: "https://example.com/data-co-op",
      offersSponsorship: false,
      sponsorshipLikelihood: "low",
    },
  ];
};

/**
 * Trigger import - admin-only endpoint handler
 * Can be called to import jobs from the placeholder scraper
 */
export const triggerImport = async (req: any, res: any): Promise<void> => {
  try {
    const adminUserId: string | undefined = req.auth?.userId;
    if (!adminUserId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const jobs = placeholderScraper();
    const results = [];

    for (const jobData of jobs) {
      const result = await importJob(jobData, adminUserId);
      results.push(result);
    }

    const successful = results.filter((r) => r.success).length;
    const duplicates = results.filter((r) => r.isDuplicate).length;

    res.status(200).json({
      message: `Import completed: ${successful} imported, ${duplicates} duplicates`,
      results,
    });
  } catch (error: any) {
    console.error("Trigger import error:", error);
    res.status(500).json({
      message: "Error during job import",
    });
  }
};