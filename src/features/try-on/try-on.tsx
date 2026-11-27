import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Download,
  ImagePlus,
  ShieldCheck,
  SlidersHorizontal,
  X,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import portrait from "@/assets/portrait.webp.asset.json";
import type { Product } from "./products";
import { framePlacement } from "./geometry";
import type { FaceLandmarker } from "@mediapipe/tasks-vision";

export function TryOn({ product }: { product: Product }) {
  const canvasRef = useRef<HTMLCanvasElement>(null),
    videoRef = useRef<HTMLVideoElement>(null),
    fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null),
    detectorRef = useRef<FaceLandmarker | null>(null);
  const detectorPromiseRef = useRef<Promise<FaceLandmarker> | null>(null);
  const [photo, setPhoto] = useState(portrait.url),
    [mode, setMode] = useState<"photo" | "camera">("photo"),
    [status, setStatus] = useState("Foto de ejemplo");
  const [adjust, setAdjust] = useState(false),
    [scale, setScale] = useState(100),
    [offset, setOffset] = useState(0),
    [loading, setLoading] = useState(false);
  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      detectorRef.current?.close();
    },
    [],
  );
  async function getDetector() {
    if (detectorRef.current) return detectorRef.current;
    if (detectorPromiseRef.current) return detectorPromiseRef.current;
    const pending = (async () => {
      const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const files = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm",
      );
      const detector = await FaceLandmarker.createFromOptions(files, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        },
        runningMode: "IMAGE",
        numFaces: 2,
      });
      detectorRef.current = detector;
      return detector;
    })();
    detectorPromiseRef.current = pending;
    try {
      return await pending;
    } catch (error) {
      detectorPromiseRef.current = null;
      throw error;
    }
  }
  useEffect(() => {
    let cancelled = false,
      raf = 0;
    const base = new Image();
    base.crossOrigin = "anonymous";
    base.src = photo;
    const frame = new Image();
    frame.crossOrigin = "anonymous";
    frame.src = product.overlay;
    let lastTime = -1,
      configured = false;
    async function render() {
      if (cancelled) return;
      const canvas = canvasRef.current,
        video = videoRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const camera = mode === "camera";
      const source = camera ? video : base;
      if (
        !source ||
        (camera && (!video || video.readyState < 2)) ||
        (!camera && !base.complete) ||
        !frame.complete
      ) {
        raf = requestAnimationFrame(() => {
          void render();
        });
        return;
      }
      const w = camera ? (video?.videoWidth ?? 960) : base.naturalWidth,
        h = camera ? (video?.videoHeight ?? 1200) : base.naturalHeight;
      if (!w || !h) return;
      if (camera && video?.currentTime === lastTime) {
        raf = requestAnimationFrame(() => {
          void render();
        });
        return;
      }
      lastTime = video?.currentTime ?? -1;
      canvas.width = w;
      canvas.height = h;
      ctx.save();
      if (camera) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(source, 0, 0, w, h);
      try {
        const detector = await getDetector();
        if (cancelled) return;
        if (!configured) {
          await detector.setOptions({ runningMode: camera ? "VIDEO" : "IMAGE" });
          configured = true;
        }
        if (cancelled) return;
        const now = performance.now();
        const result = camera ? detector.detectForVideo(source, now) : detector.detect(source);
        const face = result.faceLandmarks[0],
          left = face?.[33],
          right = face?.[263];
        if (left && right && result.faceLandmarks.length === 1) {
          const p = framePlacement(left, right, w, h),
            fw = (p.width * scale) / 100,
            fh = (fw * frame.naturalHeight) / frame.naturalWidth;
          ctx.translate(p.x, p.y + (offset * h) / 100);
          ctx.rotate(p.rotation);
          ctx.drawImage(frame, -fw / 2, -fh * 0.42, fw, fh);
          setStatus(
            camera
              ? "Rostro detectado"
              : photo === portrait.url
                ? "Foto de ejemplo"
                : "Rostro detectado",
          );
        } else
          setStatus(
            result.faceLandmarks.length > 1
              ? "Solo una persona frente a la cámara"
              : "No se detecta un rostro",
          );
      } catch {
        setStatus("Seguimiento no disponible · ajuste manual");
        const fw = (w * 0.48 * scale) / 100,
          fh = (fw * frame.naturalHeight) / frame.naturalWidth;
        ctx.drawImage(frame, w / 2 - fw / 2, h * 0.455 - fh * 0.42 + (offset * h) / 100, fw, fh);
      }
      ctx.restore();
      if (camera)
        raf = requestAnimationFrame(() => {
          void render();
        });
    }
    void render();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [photo, mode, product.overlay, scale, offset]);
  async function startCamera() {
    setLoading(true);
    setStatus("Solicitando acceso a la cámara…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1200 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      setMode("camera");
      setStatus("Buscando rostro…");
    } catch (e) {
      setStatus(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Permiso denegado. Puedes usar una foto."
          : "Cámara no disponible. Puedes usar una foto.",
      );
    } finally {
      setLoading(false);
    }
  }
  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setMode("photo");
    setStatus("Foto de ejemplo");
  }
  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = `opti-virtual-${product.id}.png`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }
  return (
    <aside className="tryon-panel">
      <div className="tryon-heading">
        <div>
          <span className="eyebrow">TU ESPEJO VIRTUAL</span>
          <h2>Pruébatelos aquí</h2>
        </div>
        <span className="live-pill">
          <span />
          Prueba 2D
        </span>
      </div>
      <div className="mirror">
        <img
          src={photo}
          alt="Retrato para prueba virtual"
          className={mode === "camera" ? "hidden" : "mirror-base"}
        />
        <video ref={videoRef} playsInline muted className="hidden" />
        <canvas
          ref={canvasRef}
          className="mirror-canvas"
          aria-label={`Prueba virtual de ${product.name}`}
        />
        <div className="mirror-top">
          <span className="photo-label">
            {mode === "photo" && photo === portrait.url ? "Modelo de ejemplo" : "Tu prueba virtual"}
          </span>
          <Button
            variant="mirror"
            size="icon"
            aria-label="Ajustar montura"
            title="Ajustar montura"
            onClick={() => setAdjust(!adjust)}
          >
            <SlidersHorizontal />
          </Button>
        </div>
        <div className="mirror-bottom">
          <span className="tracking-status">
            <span />
            {status}
          </span>
          <Button
            variant="mirror"
            size="icon"
            onClick={download}
            title="Guardar captura"
            aria-label="Guardar captura"
          >
            <Download />
          </Button>
        </div>
      </div>
      {adjust && (
        <div className="adjustments">
          <label>
            Tamaño{" "}
            <input
              aria-label="Tamaño de la montura"
              type="range"
              min="70"
              max="130"
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
            />
          </label>
          <label>
            Altura{" "}
            <input
              aria-label="Altura de la montura"
              type="range"
              min="-15"
              max="15"
              value={offset}
              onChange={(e) => setOffset(Number(e.target.value))}
            />
          </label>
          <Button
            variant="ghost"
            size="icon"
            title="Restablecer ajustes"
            aria-label="Restablecer ajustes"
            onClick={() => {
              setScale(100);
              setOffset(0);
            }}
          >
            <RotateCcw />
          </Button>
        </div>
      )}
      <div className="camera-actions">
        <Button size="lg" onClick={mode === "camera" ? stopCamera : startCamera} disabled={loading}>
          {mode === "camera" ? <X /> : <Camera />}
          {loading ? "Conectando…" : mode === "camera" ? "Apagar cámara" : "Activar mi cámara"}
        </Button>
        <Button size="lg" variant="outline" onClick={() => fileRef.current?.click()}>
          <ImagePlus />
          Usar una foto
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            stopCamera();
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === "string") setPhoto(reader.result);
            };
            reader.readAsDataURL(f);
          }}
        />
      </div>
      <p className="privacy-note">
        <ShieldCheck />
        Tu cámara y tus fotos se procesan solo en tu dispositivo.
      </p>
      <div className="selected-summary">
        <img src={product.image} alt={product.name} />
        <div>
          <span className="eyebrow">TE ESTÁS PROBANDO</span>
          <h3>
            {product.name}
            <span>{product.color}</span>
          </h3>
          <p>
            {product.material} · {product.shape}
          </p>
        </div>
        <span className={`color-dot swatch-${product.swatch}`} />
      </div>
      <p className="fit-note">La prueba es orientativa y no sustituye el ajuste en óptica.</p>
    </aside>
  );
}
