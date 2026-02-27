import { useState, useRef, useEffect } from "react";
import {
  UploadCloud,
  Camera,
  Loader2,
  CheckCircle2,
  RotateCcw,
  Shield,
  FileText,
  AlertCircle,
  ChevronRight,
  Lock,
  Fingerprint,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { uploadKYC } from "@/services/uploadKYC";

type DocType = "pan" | "aadhaar";

interface CandidateKYCProps {
  token: string | null;
  onVerified: (data: any) => void;
}

export function CandidateKYC({ token, onVerified }: CandidateKYCProps) {
  const [selectedDoc, setSelectedDoc] = useState<DocType | null>(null);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [capturedImage, setCapturedImage] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentStep = !selectedDoc
    ? 1
    : !documentFile
      ? 2
      : !capturedImage
        ? 3
        : 4;

  const parseToken = (token: string | null) => {
    if (!token) return null;
    try {
      return JSON.parse(atob(token.split(".")[1]));
    } catch {
      return null;
    }
  };

  const handleFileUpload = (file: File | null) => {
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      toast({
        title: "Invalid Format",
        description: "JPG or PNG only",
        variant: "destructive",
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Max 5MB",
        variant: "destructive",
      });
      return;
    }
    setDocumentFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    handleFileUpload(e.dataTransfer.files?.[0] || null);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => setCameraReady(true);
      }
    } catch {
      toast({
        title: "Camera Access Denied",
        description: "Allow camera permission to continue",
        variant: "destructive",
      });
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraReady(false);
  };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setCapturedImage(
          new File([blob], "profile-photo.jpg", { type: "image/jpeg" }),
        );
        stopCamera();
      },
      "image/jpeg",
      0.85,
    );
  };

  const retakeImage = () => {
    setCapturedImage(null);
    startCamera();
  };

  useEffect(() => {
    if (documentFile && !capturedImage) startCamera();
    return () => stopCamera();
  }, [documentFile]);

  const handleSubmit = async () => {
    if (!selectedDoc || !documentFile || !capturedImage) return;
    try {
      setSubmitting(true);
      const payload = parseToken(token);
      if (!payload?.candidate_id || !payload?.application_id)
        throw new Error("Invalid session");
      await uploadKYC({
        candidate_id: payload.candidate_id,
        application_id: payload.application_id,
        selectedDoc,
        documentFile,
        profileImage: capturedImage,
      });
      toast({
        title: "Document submitted",
        description: "Documents submitted successfully",
      });
      onVerified({ verified: true });
    } catch {
      toast({
        title: "Submission Failed",
        description: "Check your connection and retry",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { id: 1, label: "Document Type", icon: FileText },
    { id: 2, label: "Upload Doc", icon: UploadCloud },
    { id: 3, label: "Selfie", icon: Camera },
  ];

  return (
    <div className="fixed inset-0 bg-[#0a0a0f] text-white flex items-center justify-center overflow-y-auto px-4">
      {/* Glow — matches InterviewCompleted exactly */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-xl flex flex-col items-center gap-8">
        {/* Header icon — ping ring like InterviewCompleted */}
        <div className="relative flex items-center justify-center h-20 w-20">
          <div
            className="absolute inset-0 rounded-full bg-blue-400/20 animate-ping"
            style={{ animationDuration: "2s" }}
          />
          <div className="relative h-20 w-20 rounded-full bg-blue-400/10 border border-blue-400/30 flex items-center justify-center">
            <Fingerprint className="h-9 w-9 text-blue-400" />
          </div>
        </div>

        {/* Title */}
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Identity Verification
          </h1>
          <p className="text-white/50 text-sm max-w-sm">
            Complete your KYC to unlock your application. Takes under 2 minutes.
          </p>
        </div>

        {/* ── Stepper ── */}
        <div className="flex items-center w-full">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const done = currentStep > step.id;
            const active = currentStep === step.id;

            return (
              <div
                key={step.id}
                className="flex items-center"
                style={{ flex: idx < steps.length - 1 ? "1 1 0%" : "0 0 auto" }}
              >
                <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300"
                    style={{
                      background: done
                        ? "rgba(59,130,246,0.15)"
                        : active
                          ? "rgba(59,130,246,0.12)"
                          : "rgba(255,255,255,0.05)",
                      border: done
                        ? "1px solid rgba(59,130,246,0.4)"
                        : active
                          ? "1px solid rgba(59,130,246,0.35)"
                          : "1px solid rgba(255,255,255,0.1)",
                      boxShadow: active
                        ? "0 0 16px rgba(59,130,246,0.2)"
                        : "none",
                    }}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-blue-400" />
                    ) : (
                      <Icon
                        className="h-4 w-4"
                        style={{
                          color: active ? "#60a5fa" : "rgba(255,255,255,0.25)",
                        }}
                      />
                    )}
                  </div>
                  <span
                    className="text-xs font-medium whitespace-nowrap"
                    style={{
                      color:
                        done || active
                          ? "rgba(59,130,246,0.9)"
                          : "rgba(255,255,255,0.25)",
                    }}
                  >
                    {step.label}
                  </span>
                </div>

                {idx < steps.length - 1 && (
                  <div
                    className="flex-1 h-px mx-3 mb-5 transition-all duration-500"
                    style={{
                      background:
                        currentStep > step.id
                          ? "rgba(59,130,246,0.4)"
                          : "rgba(255,255,255,0.08)",
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Main Card — matches InterviewCompleted's border-white/10 bg-white/5 */}
        <div className="w-full rounded-2xl border border-white/10 bg-white/5 p-6 space-y-6">
          {/* STEP 1 — Document Type */}
          <div className={`transition-opacity duration-300`}>
            <SectionHeader
              icon={<FileText className="h-4 w-4 text-blue-400" />}
              title="Select Document Type"
              step={1}
              active={currentStep === 1}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
              {[
                {
                  value: "pan" as DocType,
                  label: "PAN Card",
                  sub: "Permanent Account Number",
                },
                {
                  value: "aadhaar" as DocType,
                  label: "Aadhaar Card",
                  sub: "Unique Identification",
                },
              ].map((doc) => {
                const selected = selectedDoc === doc.value;
                return (
                  <button
                    key={doc.value}
                    onClick={() => {
                      // If switching document type after one was selected, clear the uploaded file
                      if (selectedDoc && selectedDoc !== doc.value) {
                        setDocumentFile(null);
                        // reset hidden file input so same file can be reselected
                        if (fileInputRef.current)
                          fileInputRef.current.value = "";
                      }
                      setSelectedDoc(doc.value);
                    }}
                    className="relative flex items-center gap-4 p-4 rounded-xl text-left transition-all duration-200"
                    style={{
                      background: selected
                        ? "rgba(59,130,246,0.07)"
                        : "rgba(255,255,255,0.03)",
                      border: selected
                        ? "1px solid rgba(59,130,246,0.35)"
                        : "1px solid rgba(255,255,255,0.08)",
                      boxShadow: selected
                        ? "0 0 16px rgba(59,130,246,0.1)"
                        : "none",
                    }}
                  >
                    <div
                      className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center transition-all"
                      style={{
                        border: selected
                          ? "none"
                          : "2px solid rgba(255,255,255,0.15)",
                        background: selected
                          ? "rgba(59,130,246,0.8)"
                          : "transparent",
                      }}
                    >
                      {selected && (
                        <div className="w-2 h-2 bg-white rounded-full" />
                      )}
                    </div>
                    <div>
                      <div
                        className="font-semibold text-sm"
                        style={{
                          color: selected ? "#fff" : "rgba(255,255,255,0.5)",
                        }}
                      >
                        {doc.label}
                      </div>
                      <div className="text-xs mt-0.5 text-white/25">
                        {doc.sub}
                      </div>
                    </div>
                    {selected && (
                      <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Divider */}
          {selectedDoc && <div className="h-px bg-white/5" />}

          {/* STEP 2 — Upload */}
          {selectedDoc && (
            <div
              className={`transition-opacity duration-300 ${documentFile ? "opacity-30 pointer-events-none" : "opacity-100"}`}
            >
              <SectionHeader
                icon={<UploadCloud className="h-4 w-4 text-blue-400" />}
                title={`Upload ${selectedDoc === "pan" ? "PAN" : "Aadhaar"} Document`}
                step={2}
                active={currentStep === 2}
              />
              <div className="mt-4 space-y-3">
                {!documentFile ? (
                  <div
                    onDrop={handleDrop}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center justify-center p-8 sm:p-10 rounded-xl cursor-pointer transition-all duration-200"
                    style={{
                      border: `1px dashed ${dragActive ? "rgba(59,130,246,0.6)" : "rgba(255,255,255,0.12)"}`,
                      background: dragActive
                        ? "rgba(59,130,246,0.05)"
                        : "rgba(255,255,255,0.02)",
                    }}
                  >
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 bg-blue-400/10 border border-blue-400/20">
                      <UploadCloud className="h-6 w-6 text-blue-400" />
                    </div>
                    <p className="text-sm font-semibold mb-1 text-white/50">
                      Drop file or <span className="text-blue-400">browse</span>
                    </p>
                    <p className="text-xs text-white/25">
                      JPG or PNG · Max 5MB
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png"
                      className="hidden"
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0] || null)
                      }
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-blue-400/10 border border-blue-400/20">
                    <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-blue-400" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white">
                        Uploaded
                      </p>
                      <p className="text-xs truncate text-white/40">
                        {documentFile.name}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setDocumentFile(null);
                        if (fileInputRef.current)
                          fileInputRef.current.value = "";
                      }}
                      className="text-xs px-3 py-1 rounded-lg text-blue-400 bg-blue-400/10 border border-blue-400/20 transition-colors hover:bg-blue-400/20"
                    >
                      Change
                    </button>
                  </div>
                )}

                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-400/5 border border-amber-400/15">
                  <AlertCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0 text-amber-400" />
                  <p className="text-xs leading-relaxed text-white/40">
                    Ensure all document text is clearly visible with good
                    lighting and no glare.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Divider */}
          {documentFile && <div className="h-px bg-white/5" />}

          {/* STEP 3 — Selfie */}
          {documentFile && (
            <div>
              <SectionHeader
                icon={<Camera className="h-4 w-4 text-blue-400" />}
                title="Take a Live Selfie"
                step={3}
                active={currentStep === 3}
              />
              <div className="mt-4 space-y-4">
                {!capturedImage ? (
                  <>
                    <div
                      className="relative overflow-hidden rounded-2xl mx-auto transition-all duration-300"
                      style={{
                        width: "100%",
                        maxWidth: "340px",
                        aspectRatio: "4/3",
                        background: "rgba(0,0,0,0.4)",
                        border: `1px solid ${cameraReady ? "rgba(59,130,246,0.35)" : "rgba(255,255,255,0.08)"}`,
                        boxShadow: cameraReady
                          ? "0 0 32px rgba(59,130,246,0.12)"
                          : "none",
                      }}
                    >
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                      {/* Face guide oval */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div
                          style={{
                            width: "55%",
                            height: "70%",
                            border: "1.5px dashed rgba(59,130,246,0.45)",
                            borderRadius: "50%",
                          }}
                        />
                      </div>
                      {!cameraReady && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60">
                          <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
                          <span className="text-xs text-white/40">
                            Starting camera…
                          </span>
                        </div>
                      )}
                    </div>
                    <canvas ref={canvasRef} className="hidden" />
                    <div className="flex flex-col items-center gap-2">
                      <button
                        onClick={captureImage}
                        disabled={!cameraReady}
                        className="flex items-center gap-2 px-7 py-3 rounded-xl font-semibold text-sm transition-all duration-200 disabled:opacity-40 bg-blue-500 hover:bg-blue-600 text-white"
                        style={{
                          boxShadow: cameraReady
                            ? "0 0 24px rgba(59,130,246,0.3)"
                            : "none",
                        }}
                      >
                        <Camera className="h-4 w-4" /> Capture Selfie
                      </button>
                      <p className="text-xs text-center text-white/25">
                        Align your face within the oval · Good lighting
                        recommended
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div
                      className="relative overflow-hidden rounded-2xl mx-auto"
                      style={{
                        width: "100%",
                        maxWidth: "340px",
                        aspectRatio: "4/3",
                        border: "1px solid rgba(59,130,246,0.4)",
                        boxShadow: "0 0 32px rgba(59,130,246,0.15)",
                      }}
                    >
                      <img
                        src={URL.createObjectURL(capturedImage)}
                        className="w-full h-full object-cover"
                        alt="Selfie preview"
                      />
                      <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/90 text-white">
                        <CheckCircle2 className="h-3 w-3" /> Captured
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        onClick={retakeImage}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium w-full sm:w-auto justify-center border border-white/10 bg-white/5 text-white/50 hover:bg-white/10 transition-colors"
                      >
                        <RotateCcw className="h-4 w-4" /> Retake
                      </button>
                      <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="flex items-center gap-2 px-7 py-2.5 rounded-xl text-sm font-semibold w-full sm:w-auto justify-center bg-blue-500 hover:bg-blue-600 text-white transition-all disabled:opacity-60"
                        style={{ boxShadow: "0 0 20px rgba(59,130,246,0.25)" }}
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />{" "}
                            Submitting…
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            Proceed to Interview
                          </>
                        )}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Security footer */}
        <div className="flex items-center justify-center gap-6 px-2">
          <SecurityBadge
            icon={<Lock className="h-3 w-3" />}
            label="256-bit Encrypted"
          />
          <SecurityBadge
            icon={<Shield className="h-3 w-3" />}
            label="Data Protected"
          />
          <SecurityBadge
            icon={<Fingerprint className="h-3 w-3" />}
            label="Secure KYC"
          />
        </div>
      </div>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  step,
  active,
}: {
  icon: React.ReactNode;
  title: string;
  step: number;
  active: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center bg-blue-400/10 border border-blue-400/20">
        {icon}
      </div>
      <h3
        className="font-semibold text-sm sm:text-base"
        style={{
          color: active ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.3)",
        }}
      >
        {title}
      </h3>
      <div
        className="ml-auto text-xs px-2.5 py-0.5 rounded-full font-medium"
        style={{
          background: active
            ? "rgba(59,130,246,0.1)"
            : "rgba(255,255,255,0.04)",
          color: active ? "#60a5fa" : "rgba(255,255,255,0.25)",
          border: `1px solid ${active ? "rgba(59,130,246,0.25)" : "rgba(255,255,255,0.08)"}`,
        }}
      >
        Step {step}
      </div>
    </div>
  );
}

function SecurityBadge({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-white/25">{icon}</span>
      <span className="text-xs text-white/25">{label}</span>
    </div>
  );
}
