import { useSearchParams } from "react-router-dom";
import { useState, useEffect } from "react";

import { CandidateKYC } from "./CandidateKYC";
import InterviewInstructions from "./InterviewInstructions";
import InterviewCompleted from "./InterviewCompleted";

import { verifyToken } from "@/services/loginService";
import { checkInterviewStatus } from "@/services/interviewService";
import AiInterview from "./AiInterview";

type Step = "INSTRUCTIONS" | "KYC" | "INTERVIEW" | "COMPLETED" | "CAUGHT";

const ApplicationFlowWrapper = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [step, setStep] = useState<Step>("INSTRUCTIONS");
  const [loading, setLoading] = useState(true);
  const [linkExpired, setLinkExpired] = useState(false);

  const [candidateData, setCandidateData] = useState<any>(null);
  const [interviewData, setInterviewData] = useState<any>(null);

  const [applicationId, setApplicationId] = useState<number | null>(null);
  const [jobId, setJobId] = useState<number | null>(null);

  const goToNextStep = () => {
    if (step === "INSTRUCTIONS") setStep("KYC");
    else if (step === "KYC") setStep("INTERVIEW");
    else if (step === "INTERVIEW") setStep("COMPLETED");
  };

  useEffect(() => {
    if (!token) {
      setLinkExpired(true);
      setLoading(false);
      return;
    }

    let mounted = true;

    const initializeFlow = async () => {
      try {
        // 1️⃣ Verify Token
        const ok = await verifyToken(token);
        if (!mounted) return;

        if (!ok) {
          setLinkExpired(true);
          return;
        }

        // 2️⃣ Decode token
        const parts = token.split(".");
        let decoded: any = {};

        if (parts.length === 3) {
          try {
            decoded = JSON.parse(atob(parts[1]));
          } catch {}
        }

        const appId =
          decoded.application_id ??
          decoded.applicationId ??
          decoded.applicant_id ??
          null;

        const jId = decoded.job_id ?? decoded.jobId ?? null;

        if (appId) setApplicationId(Number(appId));
        if (jId) setJobId(Number(jId));

        const candidate = { token, ...decoded };
        setCandidateData(candidate);

        // 3️⃣ CHECK INTERVIEW STATUS
        if (appId) {
          try {
            const statusRes = await checkInterviewStatus(appId);
            if(Array.isArray(statusRes)){
              statusRes.forEach((item : any) => {
                if(item.Summary && item.Summary.length > 0){
                  setStep("COMPLETED")
                }
              })
            }
            if (
              Array.isArray(statusRes) &&
              statusRes.length > 0 &&
              statusRes[0]?.Status?.toLowerCase() === "completed"
            ) {
              setStep("COMPLETED");
            }
          } catch (err) {
            console.error("Status check failed:", err);
          }
        }
      } catch (err) {
        console.error("verifyToken error:", err);
        if (!mounted) return;
        setLinkExpired(true);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initializeFlow();

    return () => {
      mounted = false;
    };
  }, [token]);

  const renderStep = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center min-h-screen bg-[#0a0a0f]">
          <div className="text-white/70 animate-pulse">Validating link…</div>
        </div>
      );
    }

    if (linkExpired) {
      return (
        <div className="flex items-center justify-center min-h-screen bg-[#0a0a0f] p-6">
          <div className="max-w-lg text-center bg-white/5 border border-red-400/20 rounded-xl p-6">
            <h3 className="text-lg font-bold text-red-300 mb-2">
              Link Expired
            </h3>
            <p className="text-sm text-white/60">
              This interview link has expired or is invalid. Please contact the
              recruiter for assistance.
            </p>
          </div>
        </div>
      );
    }

    switch (step) {
      case "INSTRUCTIONS":
        return <InterviewInstructions onStart={goToNextStep} />;

      case "KYC":
        return (
          <CandidateKYC
            token={token}
            onVerified={(data: unknown) => {
              setCandidateData(data);
              setTimeout(() => goToNextStep(), 0);
            }}
          />
        );

      case "INTERVIEW":
        return (
          <AiInterview
            candidateData={candidateData}
            applicationId={applicationId ?? candidateData?.application_id}
            jobId={jobId ?? candidateData?.job_id}
            onComplete={(data: any) => {
              setInterviewData(data);
              setTimeout(() => goToNextStep(), 0);
            }}
            onCaught={(info: any) => {
              setInterviewData(info);
              setTimeout(() => setStep("CAUGHT"), 0);
            }}
          />
        );

      case "COMPLETED":
        return (
          <InterviewCompleted
            candidateData={candidateData}
            interviewData={interviewData}
          />
        );

      case "CAUGHT":
        return (
          <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center text-white p-6">
            <div className="max-w-lg text-center bg-white/5 border border-yellow-400/20 rounded-xl p-6">
              <h3 className="text-xl font-bold text-yellow-300 mb-2">
                Session Terminated
              </h3>
              <p className="text-sm text-white/60">
                The interview was closed due to policy violations.
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return <div className="min-h-screen text-white">{renderStep()}</div>;
};

export default ApplicationFlowWrapper;
