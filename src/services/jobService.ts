import axiosInstance from "@/lib/axiosInstance";

export interface JobDetail {
  Id: string;
  Name: string;
  Designation?: string;
}

// Get all jobs
export const getJobs = async (): Promise<JobDetail[]> => {
  try {
    const response = await axiosInstance.get("/jobs/");
    return response.data.data;
  } catch (error) {
    console.error("Failed to fetch jobs:", error);
    throw error;
  }
};

// Get a single job by ID
export const getJobById = async (jobId: string): Promise<JobDetail> => {
  try {
    const response = await axiosInstance.get(`/jobs/${jobId}`);
    return response.data;
  } catch (error) {
    console.error(`Failed to fetch job with ID ${jobId}:`, error);
    throw error;
  }
};
