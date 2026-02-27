import axiosInstance from "@/lib/axiosInstance";

export interface QuestionnaireItem {
  JobId: number;
  Question: string;
  Category?: string;
  Answer?: string;
  Id: number;
  CreatedDate?: string;
  ModifiedDate?: string;
}

export const getQuestionnaire = async (
  jobId: number | string,
): Promise<QuestionnaireItem[]> => {
  try {
    const response = await axiosInstance.get<QuestionnaireItem[]>(
      `/questionnaire/job/${jobId}`,
    );
    return response.data;
  } catch (error) {
    console.error("Failed to fetch questionnaire:", error);
    throw error;
  }
};
