import React, { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader } from "@/components/Loader";
import { getJobs, type JobDetail } from "@/services/jobService";
import {
  createCandidateApplication,
  CreateCandidateRequest,
} from "@/services/candidatesService";
import { useToast } from "@/hooks/use-toast";
import {
  CandidateApplicationFormValues,
  candidateApplicationSchema,
} from "@/lib/validations";
import { FORM_FIELDS, stages } from "@/constants/constant";
import { isFieldRequired } from "@/hooks/helpers";

const CreateApplications = () => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState<JobDetail[]>([]);
  const [loading, setLoading] = useState(true); // only for job fetch

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<CandidateApplicationFormValues>({
    resolver: yupResolver(candidateApplicationSchema),
  });

  /* ---------------- FETCH JOBS ---------------- */

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const data = await getJobs();
        setJobs(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  /* ---------------- SUBMIT ---------------- */

  const onSubmit = async (data: CreateCandidateRequest) => {
    try {
      const payload: CreateCandidateRequest = {
        email: data.email,
        phone: data.phone,
        firstName: data.firstName,
        middleName: data.middleName,
        lastName: data.lastName,
        jobId: data.jobId,
        resume: data.resume ?? undefined,
      };

      await createCandidateApplication(payload);

      toast({
        title: "Application Submitted Successfully",
        description: "Applicant created successfully",
      });

      reset();

      setTimeout(() => {
        navigate("/candidates");
      }, 1000);
    } catch (error: any) {
      toast({
        title: "Submission Failed",
        description: error?.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
    }
  };

  /* ---------------- INITIAL PAGE LOADING ---------------- */

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader text="Loading jobs..." />
      </div>
    );
  }

  return (
    <>
      {/* ✅ FULL SCREEN SUBMIT LOADER */}
      {isSubmitting && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <Loader text="Submitting Applicant..." />
        </div>
      )}

      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <Card className="border-0 shadow-none mx-auto">
          <CardHeader>
            <CardTitle>Create New Applicant</CardTitle>
            <CardDescription>
              Fill in candidate's details and select a job position
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {FORM_FIELDS.map((field) => {
                  const required = isFieldRequired(field.name as string);

                  return (
                    <div key={field.name} className="space-y-2">
                      <Label>
                        {field.label}
                        {required && (
                          <span className="text-red-500 ml-1">*</span>
                        )}
                      </Label>

                      {/* SELECT FIELD */}
                      {field.type === "select" && (
                        <Controller
                          control={control}
                          name={field.name}
                          render={({ field: controllerField }) => (
                            <Select
                              onValueChange={controllerField.onChange}
                              value={(controllerField.value as string) ?? ""}
                            >
                              <SelectTrigger>
                                <SelectValue
                                  placeholder={`Select ${field.label}`}
                                />
                              </SelectTrigger>
                              <SelectContent>
                                {field.name === "jobId" &&
                                  jobs.map((job) => (
                                    <SelectItem
                                      key={job.Id}
                                      value={job.Id.toString()}
                                    >
                                      {job.Name}
                                    </SelectItem>
                                  ))}

                                {field.name === "stage" &&
                                  stages.map((stage) => (
                                    <SelectItem
                                      key={stage.label}
                                      value={stage.value}
                                    >
                                      {stage.label}
                                    </SelectItem>
                                  ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      )}

                      {/* FILE FIELD */}
                      {field.type === "file" && (
                        <Input
                          type="file"
                          accept={field.accept}
                          onChange={(e) =>
                            setValue(field.name, e.target.files?.[0], {
                              shouldValidate: true,
                            })
                          }
                        />
                      )}

                      {/* NORMAL INPUT FIELD */}
                      {field.type !== "select" && field.type !== "file" && (
                        <Input
                          type={field.type}
                          placeholder={field.placeholder}
                          {...register(field.name)}
                        />
                      )}

                      {errors[field.name] && (
                        <p className="text-sm text-red-500">
                          {errors[field.name]?.message as string}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Submitting Applicant..." : "Submit"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default CreateApplications;
