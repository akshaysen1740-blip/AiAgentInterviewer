import axiosInstance from "@/lib/axiosInstance";

export interface CreateCandidateRequest {
  email: string;
  phone: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  country?: string;
  createdBy?: string;
  jobId: string;
  status?: string;
  // optional file fields (browser File objects)
  resume?: File | null;
  profile_image?: File | null;
}

export interface CandidateResponse {
  id: string;
  email: string;
  phone: string;
  firstName: string;
  middleName: string;
  lastName: string;
  country?: string;
  jobId: string;
  createdAt: string;
  status?: string;
}

// Applicant list item shape returned by /candidates/applicantlist
export interface ApplicantListItem {
  application_id: number | string;
  applicant_id: number | string;
  applicant_name: string;
  jd_id: string;
  jd_designation: string;
  interview_link?: string | null;
  status?: string;
  video_analysis?: any;
  audio_analysis?: any;
  warnings?: string[];
}

export interface QuestionAnalysis {
  question_id: number;
  technical_score: number;
  technical_reason: string;
  communication_score: number;
  communication_reason: string;
  risk_flag: "low" | "moderate" | "high";
  risk_reason: string;
}

export interface VideoAnalysisResult {
  questions: QuestionAnalysis[];
  overall: {
    technical_average_out_of_5: number;
    technical_percent: number;
    communication_average_out_of_5: number;
    communication_percent: number;
  };
  fraud_and_risk: {
    fraud_risk_index_percent: number;
    risk_level: "low" | "moderate" | "high";
    observations: string[];
  };
  decision: {
    final_percent: number;
    final_status: "Accept" | "Reject";
  };
  summary: string;
}

export interface VideoAnalysisResponse {
  result: VideoAnalysisResult;
}

// Create a new candidate application
export const createCandidateApplication = async (
  data: CreateCandidateRequest,
): Promise<CandidateResponse> => {
  try {
    const form = new FormData();

    // Text fields
    form.append("Email", data.email);
    form.append("Phone", data.phone);
    form.append("FirstName", data.firstName);
    form.append("MiddleName", data.middleName ?? "");
    form.append("LastName", data.lastName);
    form.append("Country", data.country ?? "");
    // form.append("CreatedBy", data.createdBy ?? "");
    form.append("JobId", data.jobId.toString());
    // form.append("Status", data.status ?? "true");

    // Files
    if (data.resume) {
      form.append("resume", data.resume);
    }

    // if (data.profile_image) {
    //   form.append("profile_image", data.profile_image);
    // }

    const response = await axiosInstance.post("/candidates/apply", form, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  } catch (error) {
    console.error("Failed to create candidate application:", error);
    throw error;
  }
};

//
export const getVideoAnalysis = async (applicationId: string) => {
  const response = await axiosInstance.get(
    `/video/video-analysis/${applicationId}`,
  );
  return response.data;
};

export const getAudioAnalysis = async (applicationId: string) => {
  const response = await axiosInstance.post(
    `/voice/analyze-answers/${applicationId}`,
  );
  return response.data;
};
// Get all candidates
export const getCandidates = async (): Promise<ApplicantListItem[]> => {
  try {
    const response = await axiosInstance.get("/candidates/applicantlist");
    // API returns { count: number, data: [...] }
    return response.data?.data ?? [];
  } catch (error) {
    console.error("Failed to fetch candidates:", error);
    throw error;
  }
};

// Get a single candidate by ID
export const getCandidateById = async (
  candidateId: string,
): Promise<CandidateResponse> => {
  try {
    const response = await axiosInstance.get(`/candidates/${candidateId}`);
    return response.data;
  } catch (error) {
    console.error(`Failed to fetch candidate with ID ${candidateId}:`, error);
    throw error;
  }
};

// Get applicant detail by application_id (returns detailed analysis)
export const getApplicantDetail = async (
  applicationId: string | number,
): Promise<any> => {
  try {
    const response = await axiosInstance.get(
      `/candidates/applicant-detail/${applicationId}`,
    );
    return response.data;
  } catch (error) {
    console.error(
      `Failed to fetch applicant detail for ${applicationId}:`,
      error,
    );
    throw error;
  }
};

// Update a candidate
export const updateCandidate = async (
  candidateId: string,
  data: Partial<CreateCandidateRequest>,
): Promise<CandidateResponse> => {
  try {
    const response = await axiosInstance.put(
      `/candidates/${candidateId}`,
      data,
    );
    return response.data;
  } catch (error) {
    console.error(`Failed to update candidate with ID ${candidateId}:`, error);
    throw error;
  }
};

// Delete a candidate
export const deleteCandidate = async (candidateId: string): Promise<void> => {
  try {
    await axiosInstance.delete(`/candidates/${candidateId}`);
  } catch (error) {
    console.error(`Failed to delete candidate with ID ${candidateId}:`, error);
    throw error;
  }
};
