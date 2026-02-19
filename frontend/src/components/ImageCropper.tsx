"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  FiX,
  FiZoomIn,
  FiZoomOut,
  FiRotateCw,
  FiCheck,
  FiMove,
} from "react-icons/fi";

interface ImageCropperProps {
  imageSrc: string;
  targetWidth?: number;
  targetHeight?: number;
  /** e.g. "Image 2 of 5" — shown in subtitle when batch-cropping */
  queueLabel?: string;
  onCrop: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

export default function ImageCropper({
  imageSrc,
  targetWidth = 800,
  targetHeight = 800,
  queueLabel,
  onCrop,
  onCancel,
}: ImageCropperProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [dragging, setDragging] = useState(false);

  /* ── refs so native event listeners always see latest values ── */
  const imgRef = useRef<HTMLImageElement | null>(null);
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const offsetRef = useRef(offset);
  offsetRef.current = offset;
  const rotationRef = useRef(rotation);
  rotationRef.current = rotation;
  const dragStartRef = useRef({ x: 0, y: 0 });
  const offsetAtDragStartRef = useRef({ x: 0, y: 0 });

  const FRAME_SIZE = 320;
  const MAX_SCALE = 5;

  /* ================================================================
     Initialize canvas on mount (Firefox compatibility)
     ================================================================ */

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = FRAME_SIZE;
      canvas.height = FRAME_SIZE;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        ctx.fillStyle = "#f3f4f6";
        ctx.fillRect(0, 0, FRAME_SIZE, FRAME_SIZE);
      }
    }
  }, []);

  /* ================================================================
     Helpers: min-scale & offset clamping
     ================================================================ */

  /** Minimum scale so the rotated bounding-box always fills the frame */
  const getMinScale = useCallback(
    (w: number, h: number, rot: number) => {
      const rad = (rot * Math.PI) / 180;
      const bbW = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad));
      const bbH = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
      return Math.max(FRAME_SIZE / bbW, FRAME_SIZE / bbH);
    },
    [],
  );

  /** Clamp offset so the rotated bounding-box always covers the frame */
  const clampOffset = useCallback(
    (
      ox: number,
      oy: number,
      w: number,
      h: number,
      s: number,
      rot: number,
    ): { x: number; y: number } => {
      const sw = w * s;
      const sh = h * s;
      const rad = (rot * Math.PI) / 180;
      const bbW = Math.abs(sw * Math.cos(rad)) + Math.abs(sh * Math.sin(rad));
      const bbH = Math.abs(sw * Math.sin(rad)) + Math.abs(sh * Math.cos(rad));

      const cx = ox + sw / 2;
      const cy = oy + sh / 2;

      const minCx = FRAME_SIZE - bbW / 2;
      const maxCx = bbW / 2;
      const minCy = FRAME_SIZE - bbH / 2;
      const maxCy = bbH / 2;

      const clampedCx =
        minCx > maxCx
          ? FRAME_SIZE / 2
          : Math.max(minCx, Math.min(maxCx, cx));
      const clampedCy =
        minCy > maxCy
          ? FRAME_SIZE / 2
          : Math.max(minCy, Math.min(maxCy, cy));

      return { x: clampedCx - sw / 2, y: clampedCy - sh / 2 };
    },
    [],
  );

  /* ================================================================
     Load image
     ================================================================ */

  useEffect(() => {
    let mounted = true;

    const loadImage = async () => {
      const image = new window.Image();

      // Only set crossOrigin for remote http(s) resources
      if (imageSrc.startsWith("http://") || imageSrc.startsWith("https://") || imageSrc.startsWith("data:")) {
        image.crossOrigin = "anonymous";
      }

      image.onerror = () => {
        if (!mounted) return;
        console.error("ImageCropper: failed to load image:", imageSrc);
        imgRef.current = null;
        setImg(null);
      };

      image.onload = async () => {
        if (!mounted) return;
        try {
          if (typeof image.decode === "function") {
            // Ensure image is decoded before drawing (helps Firefox)
            await image.decode();
          }
        } catch (e) {
          // ignore decode errors and continue
        }

        imgRef.current = image;
        setImg(image);

        const fitScale = Math.max(
          FRAME_SIZE / image.naturalWidth,
          FRAME_SIZE / image.naturalHeight,
        );
        setScale(fitScale);
        setOffset(
          clampOffset(
            (FRAME_SIZE - image.naturalWidth * fitScale) / 2,
            (FRAME_SIZE - image.naturalHeight * fitScale) / 2,
            image.naturalWidth,
            image.naturalHeight,
            fitScale,
            0,
          ),
        );
        setRotation(0);

        // Force immediate redraw for Firefox
        requestAnimationFrame(() => {
          const canvas = canvasRef.current;
          const ctx = canvas?.getContext("2d", { willReadFrequently: true });
          if (canvas && ctx) {
            canvas.width = FRAME_SIZE;
            canvas.height = FRAME_SIZE;
            ctx.fillStyle = "#f3f4f6";
            ctx.fillRect(0, 0, FRAME_SIZE, FRAME_SIZE);
            ctx.drawImage(
              image,
              (FRAME_SIZE - image.naturalWidth * fitScale) / 2,
              (FRAME_SIZE - image.naturalHeight * fitScale) / 2,
              image.naturalWidth * fitScale,
              image.naturalHeight * fitScale,
            );
          }
        });
      };

      // kick off load after handlers attached
      image.src = imageSrc;
    };

    loadImage();
    return () => {
      mounted = false;
    };
  }, [imageSrc, clampOffset]);

  /* ================================================================
     Draw canvas
     ================================================================ */

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    
    // Get context with Firefox optimization hint
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    canvas.width = FRAME_SIZE;
    canvas.height = FRAME_SIZE;

    ctx.clearRect(0, 0, FRAME_SIZE, FRAME_SIZE);
    ctx.fillStyle = "#f3f4f6";
    ctx.fillRect(0, 0, FRAME_SIZE, FRAME_SIZE);

    ctx.save();
    const cx = offset.x + (img.naturalWidth * scale) / 2;
    const cy = offset.y + (img.naturalHeight * scale) / 2;
    ctx.translate(cx, cy);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.translate(-cx, -cy);
    ctx.drawImage(
      img,
      offset.x,
      offset.y,
      img.naturalWidth * scale,
      img.naturalHeight * scale,
    );
    ctx.restore();

    // Frame border
    ctx.strokeStyle = "rgba(16, 185, 129, 0.6)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, FRAME_SIZE - 2, FRAME_SIZE - 2);

    // Rule-of-thirds grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 1;
    const third = FRAME_SIZE / 3;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(third * i, 0);
      ctx.lineTo(third * i, FRAME_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, third * i);
      ctx.lineTo(FRAME_SIZE, third * i);
      ctx.stroke();
    }
  }, [img, scale, offset, rotation]);

  useEffect(() => {
    // Use requestAnimationFrame for Firefox compatibility
    requestAnimationFrame(() => draw());
  }, [draw]);

  /* ================================================================
     Zoom helper — zooms toward a focal point (cursor or frame centre)
     ================================================================ */

  const zoomTo = useCallback(
    (
      newScaleRaw: number,
      focalX: number = FRAME_SIZE / 2,
      focalY: number = FRAME_SIZE / 2,
    ) => {
      const image = imgRef.current;
      if (!image) return;
      const rot = rotationRef.current;
      const minS = getMinScale(image.naturalWidth, image.naturalHeight, rot);
      const clamped = Math.max(minS, Math.min(MAX_SCALE, newScaleRaw));

      const prev = offsetRef.current;
      const prevS = scaleRef.current;

      // Keep the point under (focalX, focalY) stationary
      const newOx = focalX - ((focalX - prev.x) / prevS) * clamped;
      const newOy = focalY - ((focalY - prev.y) / prevS) * clamped;

      const clampedOff = clampOffset(
        newOx,
        newOy,
        image.naturalWidth,
        image.naturalHeight,
        clamped,
        rot,
      );
      setScale(clamped);
      setOffset(clampedOff);
    },
    [getMinScale, clampOffset],
  );

  /* ================================================================
     Mouse drag
     ================================================================ */

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    offsetAtDragStartRef.current = { ...offsetRef.current };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const image = imgRef.current;
    if (!image) return;
    const raw = {
      x:
        offsetAtDragStartRef.current.x +
        (e.clientX - dragStartRef.current.x),
      y:
        offsetAtDragStartRef.current.y +
        (e.clientY - dragStartRef.current.y),
    };
    setOffset(
      clampOffset(
        raw.x,
        raw.y,
        image.naturalWidth,
        image.naturalHeight,
        scaleRef.current,
        rotationRef.current,
      ),
    );
  };

  const handleMouseUp = () => setDragging(false);

  /* ================================================================
     Touch drag
     ================================================================ */

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    setDragging(true);
    dragStartRef.current = { x: t.clientX, y: t.clientY };
    offsetAtDragStartRef.current = { ...offsetRef.current };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!dragging) return;
    const image = imgRef.current;
    if (!image) return;
    const t = e.touches[0];
    const raw = {
      x:
        offsetAtDragStartRef.current.x +
        (t.clientX - dragStartRef.current.x),
      y:
        offsetAtDragStartRef.current.y +
        (t.clientY - dragStartRef.current.y),
    };
    setOffset(
      clampOffset(
        raw.x,
        raw.y,
        image.naturalWidth,
        image.naturalHeight,
        scaleRef.current,
        rotationRef.current,
      ),
    );
  };

  /* ================================================================
     Wheel / trackpad zoom  (native listener → passive:false)
     Prevents page scroll when cursor is over the crop canvas.
     ================================================================ */

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handler = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const image = imgRef.current;
      if (!image) return;

      const delta = e.deltaY > 0 ? -0.05 : 0.05;
      const currentScale = scaleRef.current;
      const rot = rotationRef.current;
      const minS = getMinScale(image.naturalWidth, image.naturalHeight, rot);
      const newScale = Math.max(
        minS,
        Math.min(MAX_SCALE, currentScale + delta),
      );

      // Zoom toward cursor position
      const rect = el.getBoundingClientRect();
      const focalX = e.clientX - rect.left;
      const focalY = e.clientY - rect.top;

      const prev = offsetRef.current;
      const newOx = focalX - ((focalX - prev.x) / currentScale) * newScale;
      const newOy = focalY - ((focalY - prev.y) / currentScale) * newScale;

      const clampedOff = clampOffset(
        newOx,
        newOy,
        image.naturalWidth,
        image.naturalHeight,
        newScale,
        rot,
      );
      setScale(newScale);
      setOffset(clampedOff);
    };

    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [getMinScale, clampOffset]);

  /* ================================================================
     Crop output
     ================================================================ */

  const handleCrop = useCallback(() => {
    const image = imgRef.current;
    if (!image) return;

    const outputCanvas = document.createElement("canvas");
    outputCanvas.width = targetWidth;
    outputCanvas.height = targetHeight;
    const ctx = outputCanvas.getContext("2d");
    if (!ctx) return;

    const scaleRatio = targetWidth / FRAME_SIZE;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetWidth, targetHeight);

    const s = scaleRef.current;
    const off = offsetRef.current;
    const rot = rotationRef.current;

    ctx.save();
    const cx = (off.x + (image.naturalWidth * s) / 2) * scaleRatio;
    const cy = (off.y + (image.naturalHeight * s) / 2) * scaleRatio;
    ctx.translate(cx, cy);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.translate(-cx, -cy);
    ctx.drawImage(
      image,
      off.x * scaleRatio,
      off.y * scaleRatio,
      image.naturalWidth * s * scaleRatio,
      image.naturalHeight * s * scaleRatio,
    );
    ctx.restore();

    onCrop(outputCanvas.toDataURL("image/webp", 0.9));
  }, [targetWidth, targetHeight, onCrop]);

  /* ================================================================
     Keyboard: Enter → apply crop, Escape → cancel
     ================================================================ */

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleCrop();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleCrop, onCancel]);

  /* ================================================================
     Rotate 90°
     ================================================================ */

  const handleRotate = () => {
    const image = imgRef.current;
    if (!image) return;
    const newRot = (rotation + 90) % 360;
    const minS = getMinScale(
      image.naturalWidth,
      image.naturalHeight,
      newRot,
    );
    const newScale = Math.max(minS, scale);
    setRotation(newRot);
    setScale(newScale);
    setOffset(
      clampOffset(
        offset.x,
        offset.y,
        image.naturalWidth,
        image.naturalHeight,
        newScale,
        newRot,
      ),
    );
  };

  /* ================================================================
     Reset to fit
     ================================================================ */

  const handleReset = () => {
    const image = imgRef.current;
    if (!image) return;
    const fitScale = Math.max(
      FRAME_SIZE / image.naturalWidth,
      FRAME_SIZE / image.naturalHeight,
    );
    setRotation(0);
    setScale(fitScale);
    setOffset(
      clampOffset(
        (FRAME_SIZE - image.naturalWidth * fitScale) / 2,
        (FRAME_SIZE - image.naturalHeight * fitScale) / 2,
        image.naturalWidth,
        image.naturalHeight,
        fitScale,
        0,
      ),
    );
  };

  /* ================================================================
     Render
     ================================================================ */

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
      />

      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900">
              Crop & Adjust Image
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {queueLabel ? `${queueLabel} · ` : ""}
              {targetWidth}×{targetHeight}px — drag to reposition, scroll to
              zoom
            </p>
          </div>
          <button
            onClick={onCancel}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <FiX className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Canvas */}
        <div className="p-5 flex justify-center">
          <div
            ref={containerRef}
            className="relative bg-gray-100 rounded-xl overflow-hidden shadow-inner select-none"
            style={{
              width: FRAME_SIZE,
              height: FRAME_SIZE,
              cursor: dragging ? "grabbing" : "grab",
              touchAction: "none",
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={() => setDragging(false)}
          >
            <canvas
              ref={canvasRef}
              width={FRAME_SIZE}
              height={FRAME_SIZE}
              className="block"
              style={{
                width: `${FRAME_SIZE}px`,
                height: `${FRAME_SIZE}px`,
                display: 'block',
                imageRendering: 'auto'
              }}
            />
            {!img && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-gray-400 text-sm">Loading image…</div>
              </div>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="px-5 pb-3 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => zoomTo(scaleRef.current - 0.1)}
            className="p-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
            title="Zoom Out"
          >
            <FiZoomOut size={16} />
          </button>
          <div className="px-3 py-1.5 bg-gray-50 rounded-lg text-xs font-medium text-gray-600 min-w-16 text-center">
            {Math.round(scale * 100)}%
          </div>
          <button
            type="button"
            onClick={() => zoomTo(scaleRef.current + 0.1)}
            className="p-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
            title="Zoom In"
          >
            <FiZoomIn size={16} />
          </button>
          <div className="w-px h-6 bg-gray-200 mx-1" />
          <button
            type="button"
            onClick={handleRotate}
            className="p-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
            title="Rotate 90°"
          >
            <FiRotateCw size={16} />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="p-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
            title="Reset"
          >
            <FiMove size={16} />
          </button>
        </div>

        {/* Actions */}
        <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-between">
          <span className="text-[10px] text-gray-400">
            Enter to apply · Esc to cancel
          </span>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCrop}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition flex items-center gap-2"
            >
              <FiCheck size={16} /> Apply Crop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
