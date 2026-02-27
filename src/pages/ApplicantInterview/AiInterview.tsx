import { useEffect, useRef, useState, useCallback } from "react";
import {
  Mic,
  MicOff,
  Camera,
  CheckCircle2,
  Circle,
  Loader2,
  ChevronRight,
  Volume2,
  RotateCcw,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import * as SpeechSDK from "microsoft-cognitiveservices-speech-sdk";
import { useToast } from "@/hooks/use-toast";
import {
  getQuestionnaire,
  QuestionnaireItem,
} from "@/services/questionnaireService";
import {
  addSummaryPerQuestion,
  endInterview,
  saveInterviewVideo,
} from "@/services/interviewService";

type Props = {
  candidateData: any;
  applicationId?: number | null;
  jobId?: number | null;
  onComplete: (data: any) => void;
  onCaught?: (info: any) => void;
};

const TOTAL_TIME = 15 * 60; // 15 minutes in seconds

const AiInterview = ({
  candidateData,
  applicationId,
  jobId,
  onComplete,
  onCaught,
}: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animRef = useRef<number | null>(null);

  // microsoft-cognitiveservices
  const recognizerRef = useRef<SpeechSDK.SpeechRecognizer | null>(null);
  const synthesizerRef = useRef<SpeechSDK.SpeechSynthesizer | null>(null);

  // audio recording
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  // video recording (capture camera stream in parallel)
  const videoRecorderRef = useRef<MediaRecorder | null>(null);
  const videoChunksRef = useRef<Blob[]>([]);

  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [currentQ, setCurrentQ] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [isRecording] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [finalAnswer, setFinalAnswer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [waveBars, setWaveBars] = useState<number[]>(Array(28).fill(4));
  const [answeredQuestions, setAnsweredQuestions] = useState<number[]>([]);
  const [cameraReady, setCameraReady] = useState(false);
  const [questions, setQuestions] = useState<string[]>([]);
  const [questionItems, setQuestionItems] = useState<QuestionnaireItem[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [warningStack, setWarningStack] = useState<string[]>([]);
  const faceCheckRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const { toast } = useToast();

  // ── Camera ──────────────────────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: "user" },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setCameraReady(true);
        };
      }
      // start video recorder for the full stream (video + audio)
      try {
        const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
          ? "video/webm;codecs=vp9"
          : MediaRecorder.isTypeSupported("video/webm")
            ? "video/webm"
            : "";
        if (mime) {
          const vrec = new MediaRecorder(
            stream,
            mime ? { mimeType: mime } : undefined,
          );
          videoChunksRef.current = [];
          vrec.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) videoChunksRef.current.push(e.data);
          };
          vrec.start(1000);
          videoRecorderRef.current = vrec;
        }
      } catch (err) {
        console.error("video recorder start failed", err);
      }
      setCameraError(null);
    } catch {
      setCameraError(
        "Camera/microphone access denied. Please allow permissions and reload.",
      );
    }
  }, []);

  const stopVideoRecorderAndGetBlob = (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const recorder = videoRecorderRef.current;
      if (!recorder || recorder.state === "inactive") {
        const chunks = videoChunksRef.current;
        if (chunks.length === 0) {
          resolve(null);
          return;
        }
        resolve(new Blob(chunks, { type: chunks[0].type || "video/webm" }));
        return;
      }
      recorder.onstop = () => {
        const blob = new Blob(videoChunksRef.current, {
          type: recorder.mimeType || "video/webm",
        });
        resolve(blob);
      };
      recorder.stop();
    });
  };

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  // ── Microsoft Speech SDK Methods ──────────────────────────────────────────────────────────────

  const createRecognizer = () => {
    const speechConfig = SpeechSDK.SpeechConfig.fromSubscription(
      import.meta.env.VITE_AZURE_SPEECH_KEY,
      import.meta.env.VITE_AZURE_SPEECH_REGION,
    );

    speechConfig.speechRecognitionLanguage = "en-IN";

    // 🔥 AUTO STOP ON SILENCE
    speechConfig.setProperty(
      SpeechSDK.PropertyId.SpeechServiceConnection_EndSilenceTimeoutMs,
      "1500",
    );

    const audioConfig = SpeechSDK.AudioConfig.fromDefaultMicrophoneInput();

    return new SpeechSDK.SpeechRecognizer(speechConfig, audioConfig);
  };

  const speakText = (text: string) => {
    if (!text || isListening) return;

    const speechConfig = SpeechSDK.SpeechConfig.fromSubscription(
      import.meta.env.VITE_AZURE_SPEECH_KEY,
      import.meta.env.VITE_AZURE_SPEECH_REGION,
    );

    speechConfig.speechSynthesisVoiceName = "en-IN-NeerjaNeural";

    const synthesizer = new SpeechSDK.SpeechSynthesizer(
      speechConfig,
      SpeechSDK.AudioConfig.fromDefaultSpeakerOutput(),
    );

    synthesizerRef.current = synthesizer;
    setIsSpeaking(true);

    synthesizer.speakTextAsync(
      text,
      () => {
        synthesizer.close();
        synthesizerRef.current = null;
        setIsSpeaking(false);

        startListening();
      },
      (err) => {
        console.error("TTS error", err);
        synthesizer.close();
        synthesizerRef.current = null;
        setIsSpeaking(false);
      },
    );
  };

  const startListening = () => {
    if (isListening) return;

    const recognizer = createRecognizer();
    recognizerRef.current = recognizer;

    setTranscript("");
    setFinalAnswer("");
    audioChunksRef.current = [];

    if (streamRef.current) {
      const audioStream = new MediaStream(streamRef.current.getAudioTracks());
      const recorder = new MediaRecorder(audioStream);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.start(250);
      mediaRecorderRef.current = recorder;
    }

    recognizer.recognizing = (_, e) => {
      setTranscript(e.result.text);
    };

    recognizer.recognized = (_, e) => {
      if (e.result.reason === SpeechSDK.ResultReason.RecognizedSpeech) {
        setFinalAnswer((prev) =>
          prev ? prev + " " + e.result.text : e.result.text,
        );
        setTranscript("");
      }
    };

    recognizer.sessionStopped = () => stopListening(true);

    recognizer.canceled = (s, e) => {
      console.error("Speech canceled", e);
      stopListening(false);
    };

    recognizer.startContinuousRecognitionAsync();
    setIsListening(true);
  };

  // ── STOP LISTENING ───────────────────────────────────────────────────

  const stopListening = async (autoSubmit = false) => {
    recognizerRef.current?.stopContinuousRecognitionAsync(() => {
      recognizerRef.current?.close();
      recognizerRef.current = null;
    });

    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }

    setIsListening(false);

    // if (autoSubmit) {
    //   await submitAnswer();
    // }
  };

  const forceStopListening = async () => {
    return new Promise<void>((resolve) => {
      try {
        // 🧠 stop Azure recognizer
        if (recognizerRef.current) {
          recognizerRef.current.stopContinuousRecognitionAsync(() => {
            recognizerRef.current?.close();
            recognizerRef.current = null;
            resolve();
          });
        } else {
          resolve();
        }

        // 🎙 stop media recorder
        if (
          mediaRecorderRef.current &&
          mediaRecorderRef.current.state !== "inactive"
        ) {
          mediaRecorderRef.current.stop();
        }

        setIsListening(false);
        setTranscript("");
      } catch {
        resolve();
      }
    });
  };

  useEffect(() => {
    if (questions.length > 0 && questions[currentQ]) {
      const t = setTimeout(() => {
        speakText(`${questions[currentQ]}. You may begin when you're ready.`);
      }, 1200);

      return () => clearTimeout(t);
    }
  }, [currentQ, questions]);

  // ── Timer ────────────────────────────────────────────────────────────────
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, []);

  // ── Wave animation ────────────────────────────────────────────────────────
  const animateWave = useCallback(() => {
    setWaveBars(
      Array(28)
        .fill(0)
        .map(() => (isListening ? Math.random() * 36 + 4 : 4)),
    );
    animRef.current = requestAnimationFrame(animateWave);
  }, [isListening]);

  useEffect(() => {
    if (isListening) {
      animRef.current = requestAnimationFrame(animateWave);
    } else {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      setWaveBars(Array(28).fill(4));
    }
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [isListening, animateWave]);

  // ── Auto-submit when time runs out ───────────────────────────────────────
  useEffect(() => {
    if (timeLeft === 0) {
      stopCamera();
      onComplete({ questions, transcript: finalAnswer, timedOut: true });
      synthesizerRef.current?.close();
      synthesizerRef.current = null;
    }
  }, [timeLeft]);

  // ── Init ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    startCamera();
    // fetch questions from API

    let mounted = true;
    (async () => {
      try {
        const data: QuestionnaireItem[] = await getQuestionnaire(jobId!);
        if (!mounted) return;
        if (data && data.length > 0) {
          setQuestionItems(data);
          const mapped = data.map((d) => d.Question || "");
          setQuestions(mapped.filter(Boolean));
        }
        // clear any previous face-check warnings on init
        setWarningStack([]);
      } catch (err) {
        // keep defaults on error
        console.error("Questionnaire fetch failed, using defaults", err);
      }
    })();

    return () => {
      mounted = false;
      stopCamera();
      clearInterval(timerRef.current!);
      recognizerRef.current?.close();
      recognizerRef.current = null;
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      mediaRecorderRef.current = null;
      // ensure websocket/intervals are cleaned up
      stopFaceWebsocket();
    };
  }, []);

  // Face-check via WebSocket
  const captureFrameAsBase64 = async (): Promise<string | null> => {
    try {
      if (!videoRef.current) return null;
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/png", 0.9);
      const base64 = dataUrl.split(",")[1] ?? null;
      return base64;
    } catch (err) {
      console.error("captureFrameAsBase64 error", err);
      return null;
    }
  };

  const processFaceCheckResult = useCallback(
    (data: any) => {
      try {
        const appId =
          (candidateData &&
            (candidateData.application_id || candidateData.id)) ||
          (typeof applicationId !== "undefined" ? applicationId : null) ||
          0;

        if (!data) return;

        const success = data?.success === true;
        const confidence = Number(
          data?.confidence ??
            data?.confidence_score ??
            data?.match_confidence ??
            0,
        );
        const faceCount = Number(data?.face_count ?? data?.faceCount ?? 0);
        const serverMsg = data?.message ?? data?.msg ?? null;

        // Only surface warnings to the visible stack when BOTH:
        // - multiple faces detected, and
        // - match confidence is below 70%
        // const shouldKeepWarning =
        //   faceCount && (faceCount > 1 || (confidence && confidence < 80));

        // if (!shouldKeepWarning) {
        //   setWarningCount(0);
        //   return;
        // }

        setWarningCount((w) => {
          const next = w + 1;
          setShowWarning(true);
          setTimeout(() => setShowWarning(false), 4000);

          let desc = serverMsg ?? `Multiple faces detected: ${faceCount}`;
          if (confidence && confidence < 70)
            desc += ` — Low match confidence: ${confidence}%`;
          console.log(desc, "desc");
          // Add the warning to the stack (latest first) instead of showing a toast
          setWarningStack((prev) => [desc, ...prev]);

          if (next >= 2) {
            // keep websocket/camera running; no termination
          }

          return next;
        });
      } catch (err) {
        console.error("processFaceCheckResult error", err);
      }
    },
    [candidateData, applicationId, onCaught, stopCamera, toast],
  );

  const startFaceWebsocket = useCallback(() => {
    try {
      if (wsRef.current) return;
      // use provided websocket endpoint
      const url =
        "wss://interviewaiagentbackend.azurewebsites.net/ws/face-check";

      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        // start sending frames every 5s
        faceCheckRef.current = setInterval(async () => {
          try {
            const base64 = await captureFrameAsBase64();
            if (!base64) return;
            const appId =
              (candidateData &&
                (candidateData.application_id || candidateData.id)) ||
              (typeof applicationId !== "undefined" ? applicationId : null) ||
              0;
            const payload = JSON.stringify({
              application_id: appId,
              image: base64,
            });
            ws.send(payload);
          } catch (err) {
            console.error("face-check send error", err);
          }
        }, 5000);
      };

      ws.onmessage = (ev) => {
        try {
          const text = ev.data?.toString?.() ?? null;
          let data: any = null;
          try {
            data = text ? JSON.parse(text) : null;
          } catch (e) {
            // server might send non-json; ignore
            data = null;
          }
          if (data) processFaceCheckResult(data);
        } catch (err) {
          console.error("ws onmessage error", err);
        }
      };

      ws.onerror = (e) => {
        console.error("face-check ws error", e);
      };

      ws.onclose = () => {
        if (faceCheckRef.current) {
          clearInterval(faceCheckRef.current);
          faceCheckRef.current = null;
        }
        wsRef.current = null;
      };
    } catch (err) {
      console.error("startFaceWebsocket error", err);
    }
  }, [candidateData, applicationId, processFaceCheckResult]);

  const stopFaceWebsocket = useCallback(() => {
    try {
      if (faceCheckRef.current) {
        clearInterval(faceCheckRef.current);
        faceCheckRef.current = null;
      }
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {}
        wsRef.current = null;
      }
    } catch (err) {
      console.error("stopFaceWebsocket error", err);
    }
  }, []);

  // Start websocket-based face-check when camera is ready
  useEffect(() => {
    if (cameraReady) {
      const t = setTimeout(() => startFaceWebsocket(), 500);
      return () => {
        clearTimeout(t);
        stopFaceWebsocket();
      };
    }
    return () => {
      stopFaceWebsocket();
    };
  }, [cameraReady, startFaceWebsocket, stopFaceWebsocket]);

  // Returns a Promise that resolves to the recorded audio Blob (or null).
  // If the recorder is still active it stops it first and waits for onstop.
  const stopRecordingAndGetBlob = (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder || recorder.state === "inactive") {
        const chunks = audioChunksRef.current;
        if (chunks.length === 0) {
          resolve(null);
          return;
        }
        resolve(new Blob(chunks, { type: "audio/webm" }));
        return;
      }
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        resolve(blob);
      };
      recorder.stop();
    });
  };

  // ── Submit answer ───────────────────────────────────────────────────────
  const submitAnswer = async () => {
    setIsSubmitting(true);
    setIsListening(false);
    await forceStopListening();
    const qId = Number(questionItems[currentQ]?.Id ?? currentQ + 1);
    const appId = Number(
      candidateData?.application_id ||
        candidateData?.id ||
        candidateData?.applicationId ||
        applicationId ||
        0,
    );

    // only stop+save video once, after answering the final question
    let videoBlob: Blob | null = null;
    if (currentQ === questions.length - 1) {
      try {
        videoBlob = await stopVideoRecorderAndGetBlob();
      } catch (err) {
        console.error("collect video failed", err);
      }
    }

    // stop recorder and collect audio blob before the delay
    const audioBlob = await stopRecordingAndGetBlob();
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];

    await new Promise((r) => setTimeout(r, 1200));
    synthesizerRef.current?.close();
    synthesizerRef.current = null;
    setIsSpeaking(false);

    const answerText = finalAnswer ? finalAnswer.trim() : "";

    // call per-question API
    try {
      if (audioBlob) {
        await addSummaryPerQuestion(appId, qId, answerText, audioBlob);
      } else {
        // no audio recorded — still submit answer as empty audio
        const emptyBlob = new Blob([], { type: "audio/webm" });
        await addSummaryPerQuestion(appId, qId, answerText, emptyBlob);
      }
    } catch (err) {
      console.error("addSummaryPerQuestion failed", err);
      // continue even on API error
    }

    setAnsweredQuestions((prev) => [...prev, currentQ]);

    if (currentQ < questions.length - 1) {
      setCurrentQ((q) => q + 1);
      setTranscript("");
      setFinalAnswer("");
      setIsSubmitting(false);
    } else {
      // final question answered: upload video and close
      if (videoBlob) {
        try {
          // downloadInterviewVideo(videoBlob);
          await saveInterviewVideo(appId, videoBlob);
        } catch (err) {
          console.error("saveInterviewVideo failed", err);
        }
      }

      try {
        await endInterview(appId);
      } catch (err) {
        console.error("endInterview failed", err);
      }
      stopCamera();
      clearInterval(timerRef.current!);
      onComplete({ questions, transcript: finalAnswer });
      setIsSubmitting(false);
    }
  };

  // ── Format time ──────────────────────────────────────────────────────────
  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
      .toString()
      .padStart(2, "0");
    const sec = (s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  };

  const progress = (currentQ / questions.length) * 100;
  const isWarning = timeLeft < 120;

  const downloadInterviewVideo = (videoBlob: Blob) => {
    const url = URL.createObjectURL(videoBlob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "interview_video.webm"; // file name

    document.body.appendChild(a);
    a.click();

    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col">
      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="text-center p-6 rounded-lg bg-[#0b0b10]/90 border border-white/10">
            <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
            <div className="mt-4 text-white">
              {currentQ === questions.length - 1
                ? "Saving video and answer…"
                : "Submitting answer…"}
            </div>
          </div>
        </div>
      )}
      {/* ── Top Bar ── */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0d0d18]">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-primary/20 flex items-center justify-center">
            <Camera className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">
              AI Video Interview
            </p>
            <p className="text-xs text-white/40">Agentic AI Platform</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Recording indicator */}
          <div className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 border border-white/10">
            <span
              className={`h-2 w-2 rounded-full ${isRecording ? "bg-red-500 animate-pulse" : "bg-white/30"}`}
            />
            <span className="text-xs text-white/60">
              {isRecording ? "REC" : "PAUSED"}
            </span>
          </div>

          {/* Timer */}
          <div
            className={`flex items-center gap-2 rounded-full px-4 py-1.5 border font-mono text-sm font-bold transition-colors ${
              isWarning
                ? "bg-red-500/20 border-red-500/40 text-red-400"
                : "bg-white/5 border-white/10 text-white"
            }`}
          >
            {isWarning && <AlertCircle className="h-3.5 w-3.5" />}
            {formatTime(timeLeft)}
          </div>

          <Badge
            variant="outline"
            className="border-white/20 text-white/60 text-xs"
          >
            Q {currentQ + 1} / {questions.length}
          </Badge>
        </div>
      </header>

      {/* ── Progress ── */}
      <div className="px-6 pt-3 pb-0 bg-[#0d0d18] border-b border-white/10">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-white/40">Interview Progress</span>
          <span className="text-xs text-white/40">{Math.round(progress)}%</span>
        </div>
        <Progress
          value={progress}
          className="h-1 bg-white/10 [&>div]:bg-primary mb-3"
        />
        {/* face-check warnings moved to Warning Stack under submit button */}
      </div>

      {/* ── Main Content ── */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-5 gap-0 overflow-hidden">
        {/* LEFT: Camera */}
        <div className="lg:col-span-3 flex flex-col bg-[#0a0a0f] border-r border-white/10">
          <div className="flex-1 relative overflow-hidden">
            {cameraError ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center p-8">
                <div className="h-16 w-16 rounded-full bg-red-500/10 flex items-center justify-center">
                  <Camera className="h-7 w-7 text-red-400" />
                </div>
                <p className="text-sm text-red-400 max-w-xs">{cameraError}</p>
                <Button
                  onClick={startCamera}
                  variant="outline"
                  size="sm"
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-2" /> Retry Camera
                </Button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                  style={{ minHeight: "300px" }}
                />
                {!cameraReady && (
                  <div className="absolute inset-0 bg-[#0a0a0f] flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                )}
                {/* Corner overlays */}
                <div className="absolute top-3 left-3 h-6 w-6 border-t-2 border-l-2 border-primary/60 rounded-tl" />
                <div className="absolute top-3 right-3 h-6 w-6 border-t-2 border-r-2 border-primary/60 rounded-tr" />
                <div className="absolute bottom-3 left-3 h-6 w-6 border-b-2 border-l-2 border-primary/60 rounded-bl" />
                <div className="absolute bottom-3 right-3 h-6 w-6 border-b-2 border-r-2 border-primary/60 rounded-br" />
              </>
            )}
          </div>

          {/* Waveform */}
          <div className="h-16 bg-[#0d0d18] border-t border-white/10 flex items-center justify-center gap-[3px] px-6">
            {waveBars.map((h, i) => (
              <div
                key={i}
                className="rounded-full transition-all duration-75"
                style={{
                  width: 3,
                  height: `${h}px`,
                  backgroundColor: isListening
                    ? `hsl(220, 72%, ${50 + (h / 40) * 20}%)`
                    : "rgba(255,255,255,0.15)",
                }}
              />
            ))}
            <span className="ml-4 text-xs text-white/40">
              {isListening ? "🎙 Listening..." : "Mic off"}
            </span>
          </div>
        </div>

        {/* RIGHT: Interview Panel */}
        <div className="lg:col-span-2 flex flex-col overflow-y-auto bg-[#0d0d18]">
          {/* Status Bar */}
          {/* <div className="p-4 border-b border-white/10">
            <p className="text-xs text-white/40 uppercase tracking-wider mb-2">System Status</p>
            <div className="space-y-2">
              {[
                { label: "ID Verified", ok: true },
                { label: "Camera Active", ok: cameraReady && !cameraError },
                { label: "Recording", ok: isRecording },
                { label: "Mic Active", ok: isListening },
              ].map(({ label, ok }) => (
                <div key={label} className="flex items-center gap-2.5">
                  {ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-white/20 shrink-0" />
                  )}
                  <span
                    className={`text-xs ${ok ? "text-white/70" : "text-white/30"}`}
                  >
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div> */}

          {/* Questions Progress */}
          <div className="p-4 border-b border-white/10">
            <p className="text-xs text-white/40 uppercase tracking-wider mb-2">
              Questions
            </p>
            <div className="space-y-1.5">
              {questions.slice(0, currentQ + 1).map((q, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2 rounded-lg p-2 transition-colors ${
                    i === currentQ
                      ? "bg-primary/10 border border-primary/30"
                      : ""
                  }`}
                >
                  {answeredQuestions.includes(i) ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : i === currentQ ? (
                    <ChevronRight className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-white/20 shrink-0 mt-0.5" />
                  )}
                  <span
                    className={`text-xs leading-relaxed ${
                      i === currentQ
                        ? "text-white/90"
                        : answeredQuestions.includes(i)
                          ? "text-white/40 line-through"
                          : "text-white/30"
                    }`}
                  >
                    {q.length > 55 ? q.slice(0, 55) + "…" : q}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Current Question */}
          <div className="p-4 flex-1 flex flex-col gap-4">
            <div className="flex">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-bold text-primary uppercase tracking-wider">
                    AI Question {currentQ + 1}
                  </span>
                </div>
                <div className="flex gap-3">
                  <p className="text-sm text-white leading-relaxed font-medium">
                    {questions[currentQ]}
                  </p>
                  <span className="ml-4 text-xs text-white/40 flex items-center gap-2">
                    {isSpeaking ? (
                      <>
                        <Volume2 className="h-4 w-4 text-primary" />
                        <span className="text-xs text-white/80">
                          Reading question...
                        </span>
                      </>
                    ) : isListening ? (
                      <>
                        <Mic className="h-4 w-4 text-white/80" />
                        <span className="text-xs text-white/80">
                          Listening...
                        </span>
                      </>
                    ) : (
                      <>
                        <MicOff className="h-4 w-4 text-white/30" />
                        <span className="text-xs text-white/30">Mic off</span>
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>
            {/* Transcript */}
            <div className="rounded-xl bg-white/5 border border-white/10 p-3">
              <div
                className="
                    text-sm text-white/80 leading-relaxed
                    min-h-[80px]
                    max-h-[220px]
                    overflow-y-auto
                    whitespace-pre-wrap
                    break-words
                    pr-1
                  "
              >
                {transcript ? (
                  // show the accumulated finalized text plus the live interim chunk
                  finalAnswer?.trim() ? (
                    finalAnswer.trim() + " " + transcript
                  ) : (
                    transcript
                  )
                ) : finalAnswer ? (
                  finalAnswer
                ) : (
                  <span className="text-white/25 italic">
                    {isListening
                      ? "Listening for your response..."
                      : "Press the microphone to start speaking"}
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
              {/* <Button
                // onClick={toggleListening}
                variant="outline"
                className={`w-full gap-2 border transition-colors ${
                  isListening
                    ? "bg-red-500/10 border-red-500/40 text-red-400 hover:bg-red-500/20"
                    : "bg-white/5 border-white/20 text-white hover:bg-white/10"
                }`}
              >
                {isListening ? (
                  <MicOff className="h-4 w-4" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
                {isListening ? "Stop Listening" : "Start Speaking"}
              </Button> */}

              <Button
                onClick={submitAnswer}
                disabled={
                  isSubmitting || (!finalAnswer && !transcript) || isSpeaking
                }
                className="w-full gap-2 bg-primary hover:bg-primary/90 disabled:opacity-40"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
                  </>
                ) : currentQ < questions.length - 1 ? (
                  <>
                    <ChevronRight className="h-4 w-4" /> Next
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Submit
                  </>
                )}
              </Button>
            </div>
            {/* Warning Stack (scrollable, latest on top) */}
            {warningStack.length > 0 && (
              <div className="mt-3">
                <div className="text-xs font-semibold text-white/60 mb-2">
                  Warning Stack
                </div>
                <div className="rounded-lg bg-amber-400/5 border border-amber-400/15 text-amber-300 text-xs max-h-40 overflow-y-auto no-scrollbar p-2 space-y-2">
                  {warningStack.map((w, i) => (
                    <div key={i} className="px-2 py-1 bg-amber-400/10 rounded">
                      {w}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AiInterview;
