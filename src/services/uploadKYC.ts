import axiosInstance from "@/lib/axiosInstance";

export interface UploadKYCRequest {
  candidate_id: number;
  application_id: number;
  selectedDoc: "pan" | "aadhaar";
  documentFile: File;
  profileImage: File;
}

export const uploadKYC = async ({
  candidate_id,
  application_id,
  selectedDoc,
  documentFile,
  profileImage,
}: UploadKYCRequest) => {
  try {
    const formData = new FormData();
    formData.append("candidate_id", candidate_id.toString());
    formData.append("application_id", application_id.toString());

    if (selectedDoc === "pan") {
      formData.append("pan_image", documentFile);
    } else {
      formData.append("aadhar_image", documentFile);
    }

    formData.append("profile_image", profileImage);
    for (let pair of formData.entries()) {
      console.log(pair[0], pair[1]);
    }
    const response = await axiosInstance.post(
      "/candidates/upload-documents",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    // console.log(response, "response");
    return response.data;
  } catch (error) {
    console.error("KYC upload failed:", error);
    throw error;
  }
};
