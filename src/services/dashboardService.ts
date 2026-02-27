import axiosInstance from "@/lib/axiosInstance";
export type DashboardTiles = {
  active_job_posts: number;
  open_positions: number;
  total_applicants: number;
  invited_candidates: number;
  interviews_in_progress: number;
  expired_interviews: number;
};

export type RecentApplicant = {
  full_name: string;
  designation: string;
  stage: string;
};

export type RecentJobOpening = {
  designation: string;
  start_date: string | null;
};

export type DashboardResponse = {
  tiles: DashboardTiles;
  recent_applicants: RecentApplicant[];
  recent_job_openings: RecentJobOpening[];
};

export const getDashboardSummary = async (): Promise<DashboardResponse> => {
  const res = await axiosInstance.get("/dashboard/summary");
  return res.data as DashboardResponse;
};

export default {
  getDashboardSummary,
};
