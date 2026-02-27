import axiosInstance from "@/lib/axiosInstance";

export interface SummaryItem {
  questionId: number;
  answers: string[];
}

export const replaceSummary = async (
  applicationId: string | number,
  summary: SummaryItem[],
) => {
  try {
    const response = await axiosInstance.put(
      `/interview-details/replace-summary?application_id=${applicationId}`,
      { summary },
    );
    return response.data;
  } catch (error) {
    console.error("Failed to replace summary:", error);
    throw error;
  }
};

export const addSummaryPerQuestion = (
  applicationId: number,
  questionId: number,
  answer: string,
  audioBlob: Blob,
): Promise<any> => {
  const fd = new FormData();
  fd.append("application_id", String(applicationId));
  fd.append("questionId", String(questionId));
  fd.append("answer", answer);
  // fd.append("audio", audioBlob, "audio.mp3");

  const base = (axiosInstance.defaults?.baseURL ?? "").replace(/\/$/, "");

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${base}/interview-details/add-summary`);
    xhr.setRequestHeader("Accept", "application/json");
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          resolve(null);
        }
      } else {
        reject(new Error(`add-summary failed: ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.send(fd);
  });
};

export const endInterview = async (applicationId: number) => {
  const params = new URLSearchParams();
  params.append("application_id", String(applicationId));

  const response = await axiosInstance.post(
    "/interview-details/end-interview",
    params,
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    },
  );
  return response.data;
};
export const checkInterviewStatus = async (applicationId: string | number) => {
  try {
    const response = await axiosInstance.get(
      `/interview-details/application/${applicationId}`,
    );

    return response.data;
  } catch (error) {
    console.error("Failed to fetch interview status:", error);
    throw error;
  }
};

export const saveInterviewVideo = (
  applicationId: number,
  videoBlob: Blob,
): Promise<any> => {
  const fd = new FormData();
  const date = Date.now();
  fd.append("file", videoBlob, `interview_video.${date}.webm`);

  const base = (axiosInstance.defaults?.baseURL ?? "").replace(/\/$/, "");
  const url = `${base}/video/save-video?application_id=${applicationId}`;

  console.log("UPLOAD URL:", url);
  console.log("BLOB:", videoBlob.type, videoBlob.size);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open("POST", url);

    xhr.setRequestHeader("Accept", "application/json");

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        console.log("UPLOAD %", (e.loaded / e.total) * 100);
      }
    };

    xhr.onreadystatechange = () => {
      console.log("STATE", xhr.readyState, xhr.status);
    };

    xhr.onload = () => {
      console.log("RESPONSE:", xhr.responseText);

      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          resolve(null);
        }
      } else {
        reject(new Error(`save-video failed: ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error"));
    xhr.ontimeout = () => reject(new Error("Timeout"));

    xhr.timeout = 1000 * 60 * 5;

    xhr.send(fd);
  });
};


