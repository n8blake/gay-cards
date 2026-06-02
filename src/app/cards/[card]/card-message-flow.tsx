"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

type CardMessageFlowProps = {
  card: string;
};

type Coordinates = {
  latitude: number;
  longitude: number;
  accuracy: number;
};

type BarcodeDetectorLike = {
  detect: (source: CanvasImageSource) => Promise<Array<{ rawValue: string }>>;
};

type BarcodeDetectorConstructor = new (options: {
  formats: string[];
}) => BarcodeDetectorLike;

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorConstructor;
  }
}

const emojiOptions = ["❤️", "🌈", "✨", "💅", "🏳️‍🌈", "🪩", "💖", "🔥"];

function getCardCodeFromScan(value: string) {
  try {
    const url = new URL(value);
    const cardMatch = url.pathname.match(/\/cards\/([^/?#]+)/);
    return cardMatch?.[1] ?? value.trim();
  } catch {
    return value.trim();
  }
}

function canUseBarcodeDetector() {
  return (
    typeof window !== "undefined" &&
    typeof window.BarcodeDetector === "function"
  );
}

export default function CardMessageFlow({ card }: CardMessageFlowProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanFrameRef = useRef<number | null>(null);
  const storageKey = `gay-cards:${card}:submitted`;

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.localStorage.getItem(storageKey) === "true";
  });
  const [scannerStatus, setScannerStatus] = useState(
    "Point your camera at the QR code printed on the card.",
  );
  const [manualCode, setManualCode] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [emoji, setEmoji] = useState(emojiOptions[1]);
  const [photoName, setPhotoName] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);

  useEffect(() => {
    return () => {
      if (scanFrameRef.current) {
        cancelAnimationFrame(scanFrameRef.current);
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startScanner() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerStatus("This browser cannot open a camera. Enter the card code instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setScannerStatus("Scanning... hold the printed QR code inside the camera view.");
      scanForCode();
    } catch (error) {
      const message =
        error instanceof DOMException && error.name === "NotFoundError"
          ? "No camera was found on this device. Enter the card code instead."
          : "Camera permission was not granted. Allow camera access to scan the QR code.";

      setScannerStatus(message);
    }
  }

  async function scanForCode() {
    const detector = canUseBarcodeDetector()
      ? new window.BarcodeDetector!({ formats: ["qr_code"] })
      : null;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });

    const scan = async () => {
      const video = videoRef.current;

      if (
        !video ||
        !context ||
        video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
        video.videoWidth === 0 ||
        video.videoHeight === 0
      ) {
        scanFrameRef.current = requestAnimationFrame(scan);
        return;
      }

      try {
        const scannedValue = detector
          ? (await detector.detect(video))[0]?.rawValue
          : scanVideoFrame(video, canvas, context);

        if (scannedValue) {
          unlockWithCode(scannedValue);
          return;
        }
      } catch {
        const scannedValue = scanVideoFrame(video, canvas, context);

        if (scannedValue) {
          unlockWithCode(scannedValue);
          return;
        }
      }

      scanFrameRef.current = requestAnimationFrame(scan);
    };

    scanFrameRef.current = requestAnimationFrame(scan);
  }

  function scanVideoFrame(
    video: HTMLVideoElement,
    canvas: HTMLCanvasElement,
    context: CanvasRenderingContext2D,
  ) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(imageData.data, imageData.width, imageData.height)?.data;
  }

  function unlockWithCode(value: string) {
    const scannedCard = decodeURIComponent(getCardCodeFromScan(value));

    if (scannedCard.toLowerCase() !== card.toLowerCase()) {
      setScannerStatus("That QR code belongs to a different card.");
      return;
    }

    setIsUnlocked(true);
    setScannerStatus("Card unlocked.");
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }

  function getCoordinates() {
    return new Promise<Coordinates | null>((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          });
        },
        () => resolve(null),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 },
      );
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitted) {
      return;
    }

    setIsSubmitting(true);
    const nextCoordinates = await getCoordinates();
    const nextSubmittedAt = new Date().toISOString();

    setCoordinates(nextCoordinates);
    setSubmittedAt(nextSubmittedAt);
    window.localStorage.setItem(storageKey, "true");
    setIsSubmitted(true);
    setIsSubmitting(false);

    console.info("Gay Cards submission", {
      card,
      name,
      message,
      emoji,
      photoName,
      coordinates: nextCoordinates,
      submittedAt: nextSubmittedAt,
    });
  }

  return (
    <main className="min-h-screen bg-[#fffaf2] text-slate-950">
      <div className="grid min-h-screen lg:grid-cols-[minmax(320px,0.85fr)_minmax(420px,1.15fr)]">
        <section className="relative flex flex-col justify-between overflow-hidden bg-slate-950 px-6 py-8 text-white sm:px-10">
          <div className="absolute inset-x-0 top-0 grid h-3 grid-cols-6">
            <div className="bg-red-500" />
            <div className="bg-orange-400" />
            <div className="bg-yellow-300" />
            <div className="bg-green-500" />
            <div className="bg-sky-500" />
            <div className="bg-violet-600" />
          </div>

          <div className="relative z-10">
            <p className="text-sm font-black uppercase tracking-[0.24em] text-yellow-200">
              Gay Cards
            </p>
            <h1 className="mt-5 text-6xl uppercase leading-none sm:text-8xl">
              Pride note
            </h1>
          </div>

          <div className="relative z-10 my-10 flex aspect-square w-full max-w-sm items-center justify-center self-center rounded-[2rem] border-8 border-white bg-yellow-300 text-slate-950 shadow-2xl shadow-black/30">
            <span className="max-w-[90%] overflow-hidden text-ellipsis font-mono text-[clamp(3.25rem,9vw,6rem)] font-black uppercase leading-none">
              {card}
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-3 text-sm font-bold uppercase tracking-[0.12em] text-white/80">
            <span>Scan</span>
            <span>Share</span>
            <span>Glow</span>
          </div>
        </section>

        <section className="flex items-center px-5 py-8 sm:px-8 lg:px-12">
          <div className="mx-auto w-full max-w-2xl">
            {isSubmitted ? (
              <div className="rounded-lg border-4 border-slate-950 bg-white p-6 shadow-[10px_10px_0_#0f172a] sm:p-8">
                <p className="text-sm font-black uppercase tracking-[0.2em] text-green-700">
                  Message saved
                </p>
                <h2 className="mt-3 text-5xl uppercase leading-none sm:text-6xl">
                  Thank you, {name || "friend"}.
                </h2>
                <p className="mt-4 text-lg font-medium text-slate-700">
                  This device has used its one-time form for card {card}.
                </p>
                <div className="mt-6 rounded-md bg-slate-100 p-4 font-mono text-sm text-slate-700">
                  <p>Emoji: {emoji}</p>
                  <p>Submitted: {submittedAt ?? "already recorded"}</p>
                  <p>
                    GPS:{" "}
                    {coordinates
                      ? `${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`
                      : "not available"}
                  </p>
                </div>
              </div>
            ) : !isUnlocked ? (
              <div className="rounded-lg border-4 border-slate-950 bg-white p-5 shadow-[10px_10px_0_#0f172a] sm:p-7">
                <p className="text-sm font-black uppercase tracking-[0.2em] text-violet-700">
                  Unlock card {card}
                </p>
                <h2 className="mt-3 text-5xl uppercase leading-none sm:text-6xl">
                  Scan the card
                </h2>

                <div className="mt-6 overflow-hidden rounded-lg border-4 border-slate-950 bg-slate-900">
                  <video
                    ref={videoRef}
                    className="aspect-[4/3] w-full object-cover"
                    muted
                    playsInline
                  />
                </div>

                <p className="mt-4 min-h-6 text-sm font-semibold text-slate-700">
                  {scannerStatus}
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-[auto_1fr_auto]">
                  <button
                    type="button"
                    onClick={startScanner}
                    className="rounded-md bg-slate-950 px-5 py-3 text-sm font-black uppercase tracking-[0.12em] text-white"
                  >
                    Start camera
                  </button>
                  <input
                    value={manualCode}
                    onChange={(event) => setManualCode(event.target.value)}
                    placeholder="Card code"
                    className="min-h-12 rounded-md border-2 border-slate-300 px-4 font-mono text-base font-bold outline-none focus:border-violet-600"
                  />
                  <button
                    type="button"
                    onClick={() => unlockWithCode(manualCode)}
                    className="rounded-md border-2 border-slate-950 px-5 py-3 text-sm font-black uppercase tracking-[0.12em]"
                  >
                    Unlock
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="rounded-lg border-4 border-slate-950 bg-white p-5 shadow-[10px_10px_0_#0f172a] sm:p-7"
              >
                <p className="text-sm font-black uppercase tracking-[0.2em] text-pink-700">
                  Card unlocked
                </p>
                <h2 className="mt-3 text-5xl uppercase leading-none sm:text-6xl">
                  Leave some love
                </h2>

                <label className="mt-6 block">
                  <span className="text-sm font-black uppercase tracking-[0.12em]">
                    Name
                  </span>
                  <input
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="mt-2 min-h-12 w-full rounded-md border-2 border-slate-300 px-4 text-lg font-semibold outline-none focus:border-pink-600"
                  />
                </label>

                <label className="mt-5 block">
                  <span className="text-sm font-black uppercase tracking-[0.12em]">
                    Message
                  </span>
                  <textarea
                    required
                    maxLength={180}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    className="mt-2 min-h-28 w-full resize-none rounded-md border-2 border-slate-300 px-4 py-3 text-lg font-semibold outline-none focus:border-pink-600"
                  />
                  <span className="mt-1 block text-right text-xs font-bold text-slate-500">
                    {message.length}/180
                  </span>
                </label>

                <div className="mt-5">
                  <span className="text-sm font-black uppercase tracking-[0.12em]">
                    Emoji
                  </span>
                  <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
                    {emojiOptions.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setEmoji(option)}
                        aria-pressed={emoji === option}
                        className={`aspect-square rounded-md border-2 text-2xl ${
                          emoji === option
                            ? "border-slate-950 bg-yellow-300"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="mt-5 grid gap-3 rounded-md border-2 border-dashed border-slate-300 p-4">
                  <span className="text-sm font-black uppercase tracking-[0.12em]">
                    Photo
                  </span>
                  <input
                    required
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      setPhotoName(file?.name ?? "");
                      setPhotoPreview(file ? URL.createObjectURL(file) : null);
                    }}
                    className="text-sm font-semibold"
                  />
                  {photoPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoPreview}
                      alt=""
                      className="aspect-video w-full rounded-md object-cover"
                    />
                  ) : null}
                </label>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-6 min-h-14 w-full rounded-md bg-slate-950 px-5 py-4 text-base font-black uppercase tracking-[0.14em] text-white disabled:cursor-wait disabled:bg-slate-500"
                >
                  {isSubmitting ? "Getting GPS..." : "Send pride note"}
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
