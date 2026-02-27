import * as yup from "yup";

export const candidateApplicationSchema = yup
  .object({
    jobId: yup.string().required(),
    stage: yup.string().required(),
    firstName: yup.string().required(),
    middleName: yup.string().nullable(),
    lastName: yup.string().required(),
    email: yup.string().email().required(),
    phone: yup
      .string()
      .matches(/^[6-9]\d{9}$/)
      .required(),
    resume: yup
      .mixed<File>()
      .required("Resume is required")
      .test(
        "fileExists",
        "Resume is required",
        (value) => value instanceof File,
      )
      .test(
        "fileType",
        "Resume must be PDF or DOCX",
        (value) =>
          !value ||
          value.type === "application/pdf" ||
          value.type ===
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ), // profile_image: yup.mixed<File>().nullable(),
  })
  .required(); // 👈 VERY IMPORTANT
export type CandidateApplicationFormValues = yup.Asserts<
  typeof candidateApplicationSchema
>;
