import { candidateApplicationSchema } from "@/lib/validations";

export const isFieldRequired = (field: string) => {
  const fieldSchema = (candidateApplicationSchema as any).fields?.[field];

  if (!fieldSchema) return false;

  return fieldSchema.tests?.some(
    (test: any) => test.OPTIONS?.name === "required",
  );
};
