"use client";

import { useState, useRef, useCallback } from "react";
import { FiUpload, FiLink, FiX, FiImage, FiCheck, FiMove, FiMoreVertical } from "react-icons/fi";
import ImageCropper from "./ImageCropper";

export interface ImageItem {
  id: string;
  src: string; // data URL or web URL (cropped version if edited)
  originalSrc?: string; // original uncropped source — kept so re-editing shows the full image
  type: "file" | "url";
  name?: string;
}

interface MultiImageUploaderProps {
  images: ImageItem[];
  onChange: (images: ImageItem[]) => void;
  disabled?: boolean;
  targetWidth?: number;
  targetHeight?: number;
  maxImages?: number;
}

let _idCounter = 0;
function genId() {
  return `img_${Date.now()}_${++_idCounter}`;
}

export default function MultiImageUploader({
  images,
  onChange,
  disabled = false,
  targetWidth = 800,
  targetHeight = 800,
  maxImages = 10,
}: MultiImageUploaderProps) {
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [urlInput, setUrlInput] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [cropperSrc, setCropperSrc] = useState<string | null>(null);
  const [cropperMeta, setCropperMeta] = useState<{ type: "file" | "url"; name?: string; replaceId?: string } | null>(null);
  const [pendingCropQueue, setPendingCropQueue] = useState<Array<{ src: string; type: "file" | "url"; name?: string }>>([]);
  const [cropQueueTotal, setCropQueueTotal] = useState(0);
  const [cropQueueIndex, setCropQueueIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const checkDimensionsAndAdd = useCallback(
    (src: string, type: "file" | "url", name?: string, replaceId?: string) => {
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        // If image doesn't match target aspect ratio (tolerance ±5%), show cropper
        const aspectTarget = targetWidth / targetHeight;
        const aspectImage = img.naturalWidth / img.naturalHeight;
        const needsCrop =
          Math.abs(aspectImage - aspectTarget) > 0.05 ||
          img.naturalWidth < targetWidth * 0.5 ||
          img.naturalHeight < targetHeight * 0.5 ||
          img.naturalWidth > targetWidth * 3 ||
          img.naturalHeight > targetHeight * 3;

        if (needsCrop) {
          setCropperSrc(src);
          setCropperMeta({ type, name, replaceId });
        } else {
          if (replaceId) {
            // Replace existing image
            onChange(images.map((img) => (img.id === replaceId ? { ...img, src, type, name } : img)));
          } else {
            // Add new image
            onChange([...images, { id: genId(), src, type, name }]);
          }
        }
      };
      img.onerror = () => {
        // Still add it even if we can't load (URL might be valid but CORS-blocked)
        if (replaceId) {
          onChange(images.map((img) => (img.id === replaceId ? { ...img, src, type, name } : img)));
        } else {
          onChange([...images, { id: genId(), src, type, name }]);
        }
      };
      img.src = src;
    },
    [images, onChange, targetWidth, targetHeight]
  );

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      const fileArr = Array.from(files).filter((f) => f.type.startsWith("image/"));
      if (fileArr.length === 0) return;

      // Process all files through the cropper queue
      const queue: Array<{ src: string; type: "file" | "url"; name?: string }> = [];
      let processed = 0;

      fileArr.forEach((file) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const src = ev.target?.result as string;
          queue.push({ src, type: "file", name: file.name });
          processed++;
          
          if (processed === fileArr.length) {
            // All files loaded — set up queue and process first
            setCropQueueTotal(queue.length);
            setCropQueueIndex(1);
            if (queue.length > 1) {
              setPendingCropQueue(queue.slice(1));
            }
            checkDimensionsAndAdd(queue[0].src, queue[0].type, queue[0].name);
          }
        };
        reader.readAsDataURL(file);
      });
    },
    [checkDimensionsAndAdd]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (disabled) return;
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        handleFiles(files);
      }
    },
    [disabled, handleFiles]
  );

  const handleUrlAdd = () => {
    const url = urlInput.trim();
    if (!url) return;
    checkDimensionsAndAdd(url, "url", url);
    setUrlInput("");
  };

  const handleUrlKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleUrlAdd();
    }
  };

  const removeImage = (id: string) => {
    onChange(images.filter((img) => img.id !== id));
  };

  // Reorder drag handlers
  const handleReorderDragStart = (idx: number) => {
    setDragIndex(idx);
  };

  const handleReorderDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    setDragOverIndex(idx);
  };

  const handleReorderDrop = (idx: number) => {
    if (dragIndex === null || dragIndex === idx) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }
    const reordered = [...images];
    const [moved] = reordered.splice(dragIndex, 1);
    reordered.splice(idx, 0, moved);
    onChange(reordered);
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleCropDone = (croppedDataUrl: string) => {
    const replaceId = cropperMeta?.replaceId;
    if (replaceId) {
      // Replace existing image — keep its originalSrc intact
      onChange(images.map((img) => (img.id === replaceId ? { ...img, src: croppedDataUrl } : img)));
    } else {
      // Add new image — store original so re-editing shows the full picture
      onChange([
        ...images,
        {
          id: genId(),
          src: croppedDataUrl,
          originalSrc: cropperSrc ?? undefined,
          type: cropperMeta?.type || "file",
          name: cropperMeta?.name,
        },
      ]);
    }

    // Process next in queue
    if (pendingCropQueue.length > 0) {
      const [next, ...rest] = pendingCropQueue;
      setPendingCropQueue(rest);
      setCropQueueIndex((i) => i + 1);
      setCropperSrc(next.src);
      setCropperMeta({ type: next.type, name: next.name });
    } else {
      setCropperSrc(null);
      setCropperMeta(null);
      setCropQueueTotal(0);
      setCropQueueIndex(0);
    }
  };

  const handleCropCancel = () => {
    const replaceId = cropperMeta?.replaceId;
    if (!replaceId && cropperSrc) {
      // Skip crop for new images — add the original as-is
      onChange([
        ...images,
        { id: genId(), src: cropperSrc, type: cropperMeta?.type || "file", name: cropperMeta?.name },
      ]);
    }

    // Process next in queue
    if (pendingCropQueue.length > 0) {
      const [next, ...rest] = pendingCropQueue;
      setPendingCropQueue(rest);
      setCropQueueIndex((i) => i + 1);
      setCropperSrc(next.src);
      setCropperMeta({ type: next.type, name: next.name });
    } else {
      setCropperSrc(null);
      setCropperMeta(null);
      setCropQueueTotal(0);
      setCropQueueIndex(0);
    }
  };

  const handleEditImage = (img: ImageItem) => {
    if (disabled) return;
    // Use the original source so the full image is visible for re-cropping
    setCropperSrc(img.originalSrc || img.src);
    setCropQueueTotal(0); // not a batch
    setCropQueueIndex(0);
    setCropperMeta({ type: img.type, name: img.name, replaceId: img.id });
  };

  return (
    <div className="border border-gray-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <label className="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <FiImage size={16} className="text-emerald-600" /> Product Images
          <span className="text-xs font-normal text-gray-400">
            ({images.length}/{maxImages})
          </span>
        </label>
        {!disabled && (
          <div className="flex bg-gray-100 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setMode("upload")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                mode === "upload" ? "bg-white text-emerald-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <FiUpload size={12} className="inline mr-1" /> Upload
            </button>
            <button
              type="button"
              onClick={() => setMode("url")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                mode === "url" ? "bg-white text-emerald-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <FiLink size={12} className="inline mr-1" /> URL
            </button>
          </div>
        )}
      </div>

      {/* Existing images grid with reorder */}
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {images.map((img, idx) => (
            <div
              key={img.id}
              draggable={!disabled}
              onDragStart={() => handleReorderDragStart(idx)}
              onDragOver={(e) => handleReorderDragOver(e, idx)}
              onDrop={() => handleReorderDrop(idx)}
              onDragEnd={() => {
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              onClick={() => handleEditImage(img)}
              className={`relative group w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                disabled ? "" : "cursor-pointer"
              } ${
                dragOverIndex === idx
                  ? "border-emerald-500 scale-105"
                  : dragIndex === idx
                  ? "border-emerald-300 opacity-50"
                  : "border-gray-200 hover:border-emerald-300"
              }`}
            >
              <img src={img.src} alt={img.name || `Image ${idx + 1}`} className="w-full h-full object-cover" />
              {idx === 0 && (
                <span className="absolute bottom-0 left-0 right-0 bg-emerald-600 text-white text-[8px] font-bold text-center py-0.5">
                  PRIMARY
                </span>
              )}
              {!disabled && (
                <>
                  {/* Remove button — z-10 and stopPropagation to sit above overlay */}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); e.preventDefault(); removeImage(img.id); }}
                    className="absolute top-1 right-1 z-10 p-1 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition shadow-lg"
                  >
                    <FiX size={10} />
                  </button>
                  <div className="absolute top-0 left-0 p-0.5 text-white opacity-0 group-hover:opacity-70 transition cursor-grab pointer-events-none">
                    <span className="text-white text-[10px] font-bold bg-black/50 px-2 py-1 rounded-full">
                      Edit
                    </span>
                    
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload area or URL input */}
      {!disabled && images.length < maxImages && (
        <>
          {mode === "upload" ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition ${
                dragOver
                  ? "border-emerald-400 bg-emerald-50"
                  : "border-emerald-200 hover:border-emerald-400 bg-emerald-50/30"
              }`}
            >
              <FiUpload className="mx-auto text-emerald-400 mb-1.5" size={22} />
              <p className="text-sm text-emerald-700 font-medium">
                Click to upload or drag & drop
              </p>
              <p className="text-[10px] text-gray-400 mt-0.5">
                PNG, JPG, WebP · Max 5MB each · Multiple files supported
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => e.target.files && handleFiles(e.target.files)}
                className="hidden"
              />
            </div>
          ) : (
            <div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={handleUrlKeyDown}
                  placeholder="https://example.com/image.jpg"
                  className="flex-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleUrlAdd}
                  disabled={!urlInput.trim()}
                  className="px-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-200 disabled:text-gray-400 text-white rounded-lg transition"
                >
                  <FiCheck size={16} />
                </button>
              </div>
              <p className="text-[10px] text-gray-400 mt-1.5">
                Enter URL and click ✓ or press Enter. Image will appear as a tag.
              </p>

              {/* URL tags */}
              {images.filter((i) => i.type === "url").length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {images
                    .filter((i) => i.type === "url")
                    .map((img) => (
                      <span
                        key={img.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-medium rounded-full border border-emerald-200 max-w-48 group"
                      >
                        <FiLink size={10} />
                        <span className="truncate">{img.name || img.src}</span>
                        <button
                          type="button"
                          onClick={() => removeImage(img.id)}
                          className="p-0.5 hover:bg-emerald-200 rounded-full transition ml-0.5"
                        >
                          <FiX size={10} />
                        </button>
                      </span>
                    ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {disabled && images.length === 0 && (
        <div className="text-center py-4">
          <FiImage className="mx-auto text-gray-300 mb-1" size={28} />
          <p className="text-xs text-gray-400">No images</p>
        </div>
      )}

      {/* Image Cropper Modal */}
      {cropperSrc && (
        <ImageCropper
          imageSrc={cropperSrc}
          targetWidth={targetWidth}
          targetHeight={targetHeight}
          queueLabel={
            cropQueueTotal > 1
              ? `Image ${cropQueueIndex} of ${cropQueueTotal}`
              : undefined
          }
          onCrop={handleCropDone}
          onCancel={handleCropCancel}
        />
      )}
    </div>
  );
}
