import { CandidateApplicationFormValues } from "@/lib/validations";

type FieldType = "text" | "email" | "tel" | "file" | "select";
type SelectFieldConfig = {
  name: Extract<keyof CandidateApplicationFormValues, "jobId" | "stage">;
  label: string;
  type: "select";
};

type InputFieldConfig = {
  name: Exclude<keyof CandidateApplicationFormValues, "jobId" | "stage">;
  label: string;
  type: "text" | "email" | "tel" | "file";
  placeholder?: string;
  accept?: string;
};
type FormFieldConfig = SelectFieldConfig | InputFieldConfig;

export const stages = [
  {
    label: "L1",
    value: "L1",
  },
  {
    label: "L2",
    value: "L2",
  },
  {
    label: "HR",
    value: "HR",
  },
];

export const FORM_FIELDS: FormFieldConfig[] = [
  {
    name: "jobId",
    label: "Job Position",
    type: "select",
  },
  {
    name: "stage",
    label: "Stage",
    type: "select",
  },
  {
    name: "firstName",
    label: "First Name",
    type: "text",
    placeholder: "Enter candidate's first name",
  },
  {
    name: "middleName",
    label: "Middle Name",
    type: "text",
    placeholder: "Enter candidate's middle name",
  },
  {
    name: "lastName",
    label: "Last Name",
    type: "text",
    placeholder: "Enter candidate's last name",
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    placeholder: "Enter candidate's email",
  },
  {
    name: "phone",
    label: "Phone",
    type: "tel",
    placeholder: "Enter candidate's phone number",
  },
  {
    name: "resume",
    label: "Resume (.pdf/.docx)",
    type: "file",
    accept: ".pdf,.docx",
  },
];
