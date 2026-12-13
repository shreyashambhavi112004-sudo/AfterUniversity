// API response types matching backend shapes (backend/src is source of truth)

export interface AuthUser {
  id: string;
  name: string;
  universityEmail: string;
  personalEmail: string;
  role: "student" | "employer" | "admin";
  universityEmailVerified: boolean;
  personalEmailVerified: boolean;
}

// Auth

export interface RegisterResponse {
  message: string;
  userId?: string;
}

export interface VerifyEmailResponse {
  message: string;
  universityEmailVerified: boolean;
  personalEmailVerified: boolean;
}

export interface ResendVerificationResponse {
  message: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  user: AuthUser;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export interface GetMeResponse {
  user: AuthUser;
}

export interface ChangePersonalEmailResponse {
  message: string;
}

export interface VerifyPersonalEmailChangeResponse {
  message: string;
  user?: AuthUser;
}

// Jobs

export type JobType = "internal" | "external";
export type ModerationStatus = "pending" | "approved" | "rejected";
export type JobStatus = "active" | "expired";
export type Source = "manual" | "scraped";
export type SponsorshipLikelihood = "low" | "medium" | "high";

export interface Job {
  _id: string;
  title: string;
  company: string;
  location: string;
  type: JobType;
  description: string;
  salary?: number;
  skills?: string[];
  createdBy: string;
  employerStatus: "pending" | "approved" | "rejected";
  moderationStatus: ModerationStatus;
  source: Source;
  sourceName?: string;
  externalUrl?: string;
  offersSponsorship: boolean;
  sponsorshipLikelihood: SponsorshipLikelihood;
  expiresAt?: string;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
}

export interface JobsListResponse {
  jobs: Job[];
  currentPage: number;
  totalPages: number;
  totalJobs: number;
}

export interface JobResponse {
  job: Job;
}

export interface CreateJobBody {
  title: string;
  company: string;
  location: string;
  type: JobType;
  description: string;
  source: "manual";
  salary?: number;
  skills?: string[];
  offersSponsorship?: boolean;
  sponsorshipLikelihood?: SponsorshipLikelihood;
  expiresAt?: string;
}

export interface JobActionResponse {
  message: string;
  job?: Job;
}

export interface MyJobsResponse {
  jobs: Job[];
}

export interface Application {
  _id: string;
  job: string;
  status: "applied" | "shortlisted" | "rejected" | "withdrawn";
  appliedAt?: string;
  coverNote?: string;
  cvUrl?: string;
}

export interface ApplicationWithJob {
  _id: string;
  status: "applied" | "shortlisted" | "rejected" | "withdrawn";
  appliedAt?: string;
  coverNote?: string;
  cvUrl?: string;
  job: {
    _id: string;
    title: string;
    company: string;
    type: JobType;
    moderationStatus: ModerationStatus;
  };
}

export interface MyApplicationsResponse {
  applications: ApplicationWithJob[];
}

export interface ApplyResponse {
  message: string;
  application: {
    id: string;
    job: string;
    status: string;
  };
}

export interface WithdrawResponse {
  message: string;
}

export interface Applicant {
  _id: string;
  student: {
    _id: string;
    name: string;
    universityEmail: string;
  };
  status: "applied" | "shortlisted" | "rejected" | "withdrawn";
  appliedAt?: string;
  coverNote?: string;
  cvUrl?: string;
}

export interface ApplicantsResponse {
  applicants: Applicant[];
}

export interface ApplicationStatusResponse {
  message: string;
  application: Application;
}

export interface Employer {
  _id: string;
  name: string;
  employerStatus: "pending" | "approved" | "rejected";
}

export interface PendingEmployersResponse {
  employers: Employer[];
}

export interface EmployerStatusResponse {
  message: string;
  user?: AuthUser;
}

export interface PendingJobsResponse {
  jobs: Job[];
}

export interface JobImportTriggerResponse {
  message: string;
}

// Marketplace

export type Condition = "new" | "like-new" | "good" | "fair";

export interface MarketplaceSeller {
  _id: string;
  name: string;
  email: string;
}

export interface MarketplaceItem {
  _id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  condition: Condition;
  images: string[];
  location: string;
  seller: MarketplaceSeller;
  isSold: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceListResponse {
  success: boolean;
  count: number;
  items: MarketplaceItem[];
}

export interface MarketplaceItemResponse {
  success: boolean;
  item: MarketplaceItem;
}

export interface MarketplaceCreateResponse {
  success: boolean;
  message: string;
  item: MarketplaceItem;
}

export interface MarketplaceUpdateResponse {
  success: boolean;
  message: string;
  item: MarketplaceItem;
}

export interface MarketplaceDeleteResponse {
  success: boolean;
  message: string;
}
