import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getApplicantDetail } from "@/services/candidatesService";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const ApplicantDetail = () => {
  const { applicationId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mountedAnim, setMountedAnim] = useState(false);

  const statusVariant = {
    Completed: "success",
    Processing: "warning",
    Initiated: "initiated",
    "Not-Initiated": "notInitiated",
  };

  useEffect(() => {
    let mounted = true;

    const fetch = async () => {
      if (!applicationId) return;
      try {
        setLoading(true);
        const resp = await getApplicantDetail(applicationId);
        if (!mounted) return;
        setData(resp);
      } catch (err: any) {
        console.error(err);
        if (mounted) setError(err?.message ?? "Failed to load");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetch();
    // trigger enter animation
    const t = setTimeout(() => setMountedAnim(true), 10);
    return () => {
      mounted = false;
      clearTimeout(t);
    };
  }, [applicationId]);

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const getMediaUrl = (path?: string | null) =>
    path ? `${BASE_URL}/${path}` : null;

  const handleInterviewAction = () => {
    if (!data?.interview_link) return;

    navigator.clipboard.writeText(data.interview_link);
  };

  return (
    <div
      className={`space-y-6 transition-transform duration-200 ${mountedAnim ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4"}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            className="bg-sidebar text-sidebar-foreground hover:bg-sidebar-hover"
          >
            Back
          </Button>
          <h2 className="text-2xl font-semibold text-foreground mt-3">
            Applicant Detail
          </h2>
          <p className="text-sm text-muted-foreground">
            Detail view with analysis and uploaded documents
          </p>
        </div>
        <div className="flex items-center gap-3">
          {data?.status && (
            <Badge variant={statusVariant[data.status] || "default"}>
              {data.status}
            </Badge>
          )}
          <div className="text-sm text-muted-foreground">
            Application ID: <span className="font-medium">{applicationId}</span>
          </div>
        </div>
      </div>

      {loading && <div className="text-sm text-muted-foreground">Loading…</div>}
      {error && <div className="text-sm text-destructive">Error: {error}</div>}

      {data && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start gap-6">
              {/* PROFILE */}
              <div className="flex gap-5 items-center">
                <img
                  src={getMediaUrl(data.profile_image) || "/user.png"}
                  className="h-24 w-24 rounded-xl object-cover border"
                />

                <div>
                  <div className="text-xl font-semibold">
                    {data.applicant_name || data.name}
                  </div>

                  <div className="text-muted-foreground text-sm">
                    {data.jd_designation}
                  </div>

                  <div className="text-sm text-muted-foreground mt-1">
                    {data.email} • {data.phone}
                  </div>
                </div>
              </div>

              {/* STATUS */}
              <Badge variant={statusVariant[data.status] || "default"}>
                {data.status}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="grid grid-cols-3 gap-6">
            {/* SUMMARY */}
            <div className="col-span-2 space-y-4">
              <h4 className="font-semibold">Interview Summary</h4>
              {/* <div
                className={`rounded-lg border p-3 text-sm
          ${
            data.summary?.length
              ? "border-green-300 bg-green-50 text-green-700"
              : "border-red-300 bg-red-50 text-red-700 "
          }`}
              >
                {data.warnings?.length && "No Summary Found"}
              </div> */}
              {data.summary?.map((item: any, i: number) => (
                <Card key={i} className="border bg-muted/30">
                  <CardContent className="p-4 space-y-2">
                    <div className="font-medium text-sm">{item.question}</div>

                    <div className="text-sm text-muted-foreground">
                      {item.user_answer || "No answer provided"}
                    </div>

                    {item.audio_url && (
                      <audio
                        controls
                        className="w-full mt-2"
                        src={getMediaUrl(item.audio_url)}
                      />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* SIDEBAR */}
            <div className="space-y-6">
              {/* WARNINGS */}
              <div>
                <h4 className="font-semibold mb-2">Warnings</h4>

                <div
                  className={`rounded-lg border p-3 text-sm
          ${
            data.warnings?.length
              ? "border-red-300 bg-red-50 text-red-700"
              : "border-green-300 bg-green-50 text-green-700"
          }`}
                >
                  {data.warnings?.length
                    ? data.warnings.map((w: string, i: number) => (
                        <div key={i}>⚠ {w}</div>
                      ))
                    : "No warnings detected"}
                </div>
              </div>

              {/* DOCUMENTS */}
              <div>
                <h4 className="font-semibold mb-2">Documents</h4>

                {data.aadhaar_pan?.aadhaar_url ? (
                  <a
                    href={getMediaUrl(data.aadhaar_pan.aadhaar_url)}
                    target="_blank"
                    className="block text-primary underline text-sm"
                  >
                    View Aadhaar
                  </a>
                ) : (
                  <div className="text-muted-foreground text-sm">Aadhaar —</div>
                )}

                {data.aadhaar_pan?.pan_url ? (
                  <a
                    href={getMediaUrl(data.aadhaar_pan.pan_url)}
                    target="_blank"
                    className="block text-primary underline text-sm mt-1"
                  >
                    View PAN
                  </a>
                ) : (
                  <div className="text-muted-foreground text-sm">PAN —</div>
                )}
              </div>

              {/* INTERVIEW ACTION */}
              {data.status !== "Completed" && data.interview_link && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleInterviewAction}
                  className="w-full"
                >
                  Copy Interview Link
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ApplicantDetail;
