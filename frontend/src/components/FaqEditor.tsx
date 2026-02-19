"use client";

import { useState, useRef, useEffect } from "react";
import { FiPlus, FiTrash2, FiMenu, FiChevronDown, FiHelpCircle } from "react-icons/fi";

export interface FaqItem {
  question: string;
  answer: string;
}

interface FaqEditorProps {
  faqs: FaqItem[];
  onChange: (faqs: FaqItem[]) => void;
  disabled?: boolean;
}

export default function FaqEditor({ faqs, onChange, disabled = false }: FaqEditorProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragStartY, setDragStartY] = useState(0);
  const [currentY, setCurrentY] = useState(0);
  const [draggedItemRect, setDraggedItemRect] = useState<DOMRect | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const addFaq = () => {
    onChange([...faqs, { question: "", answer: "" }]);
    setExpandedIndex(faqs.length);
  };

  const removeFaq = (index: number) => {
    const updated = faqs.filter((_, i) => i !== index);
    onChange(updated);
    if (expandedIndex === index) setExpandedIndex(null);
    else if (expandedIndex !== null && expandedIndex > index) setExpandedIndex(expandedIndex - 1);
  };

  const updateFaq = (index: number, field: "question" | "answer", value: string) => {
    const updated = faqs.map((faq, i) => (i === index ? { ...faq, [field]: value } : faq));
    onChange(updated);
  };

  const handleMouseDown = (e: React.MouseEvent, index: number) => {
    if (disabled) return;

    const itemElement = (e.currentTarget as HTMLElement).closest('[data-faq-index]') as HTMLElement;
    if (!itemElement) return;

    const rect = itemElement.getBoundingClientRect();
    
    setDraggedIndex(index);
    setDraggedItemRect(rect);
    setDragStartY(e.clientY);
    setCurrentY(e.clientY);
    setIsDragging(true);
    setDropIndex(index);

    // Prevent text selection during drag
    e.preventDefault();
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging || draggedIndex === null || !containerRef.current) return;

    setCurrentY(e.clientY);

    const mouseY = e.clientY;
    const items = Array.from(containerRef.current.querySelectorAll('[data-faq-index]'));
    
    let newDropIndex = draggedIndex;
    let minDistance = Infinity;
    
    // Find the item closest to the mouse cursor
    items.forEach((item) => {
      const el = item as HTMLElement;
      const index = parseInt(el.dataset.faqIndex || '0');
      
      if (index === draggedIndex) return;
      
      const rect = el.getBoundingClientRect();
      const itemMiddle = rect.top + rect.height / 2;
      const distance = Math.abs(mouseY - itemMiddle);
      
      if (distance < minDistance) {
        minDistance = distance;
        
        // If mouse is above the middle of this item, we want to drop before it
        // If mouse is below the middle, we want to drop after it
        if (mouseY < itemMiddle) {
          newDropIndex = index;
        } else {
          // Drop after this item means:
          // - If this item comes before the dragged item, drop at index + 1
          // - If this item comes after the dragged item, drop at index (because dragged will be removed first)
          newDropIndex = index < draggedIndex ? index + 1 : index;
        }
      }
    });

    // Also consider the original position as a valid drop spot so user can drop back
    if (draggedItemRect) {
      const originalMiddle = draggedItemRect.top + draggedItemRect.height / 2;
      const originalDistance = Math.abs(mouseY - originalMiddle);
      if (originalDistance <= minDistance) {
        // If closest to original, allow dropIndex to be the original index
        newDropIndex = draggedIndex;
      }
    }

    setDropIndex(newDropIndex);
  };

  const handleMouseUp = () => {
    if (!isDragging || draggedIndex === null || dropIndex === null) {
      setIsDragging(false);
      setDraggedIndex(null);
      setDropIndex(null);
      return;
    }

    // Perform the reorder
    if (draggedIndex !== dropIndex) {
      const updated = [...faqs];
      const draggedItem = updated[draggedIndex];
      updated.splice(draggedIndex, 1);
      updated.splice(dropIndex, 0, draggedItem);
      onChange(updated);

      // Update expanded index if it was affected
      if (expandedIndex === draggedIndex) {
        setExpandedIndex(dropIndex);
      } else if (expandedIndex !== null) {
        if (draggedIndex < dropIndex) {
          if (expandedIndex > draggedIndex && expandedIndex <= dropIndex) {
            setExpandedIndex(expandedIndex - 1);
          }
        } else {
          if (expandedIndex < draggedIndex && expandedIndex >= dropIndex) {
            setExpandedIndex(expandedIndex + 1);
          }
        }
      }
    }

    setIsDragging(false);
    setDraggedIndex(null);
    setDropIndex(null);
    setDraggedItemRect(null);
  };

  // Add global mouse event listeners
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [isDragging, draggedIndex, dropIndex, faqs]);

  return (
    <div className="border border-gray-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <label className="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <FiHelpCircle size={16} className="text-emerald-600" /> FAQ
          <span className="text-xs font-normal text-gray-400">({faqs.length} items)</span>
        </label>
        {!disabled && (
          <button
            type="button"
            onClick={addFaq}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition"
          >
            <FiPlus size={12} /> Add Q&A
          </button>
        )}
      </div>

      {faqs.length === 0 ? (
        <div className="text-center py-6 bg-gray-50 rounded-lg">
          <FiHelpCircle className="mx-auto text-gray-300 mb-2" size={24} />
          <p className="text-xs text-gray-400">
            {disabled ? "No FAQ items" : "No FAQ items yet. Click \"Add Q&A\" to get started."}
          </p>
        </div>
      ) : (
        <div className="space-y-2" ref={containerRef}>
          {faqs.map((faq, index) => {
            // Calculate display order during drag
            let visualIndex = index;
            let showPlaceholderBefore = false;
            let showPlaceholderAfter = false;

            if (isDragging && draggedIndex !== null && dropIndex !== null) {
              // Handle the dragged item - render a placeholder at original position when appropriate
              if (index === draggedIndex) {
                if (dropIndex === draggedIndex) {
                  // Show placeholder where the dragged item originated
                  return (
                    <div key={index}>
                      <div
                        className="border-2 border-dashed border-emerald-400 rounded-lg bg-emerald-50/50 mb-2 transition-all duration-200 ease-out"
                        style={{ height: draggedItemRect?.height || 60 }}
                      >
                        <div className="flex items-center justify-center h-full text-emerald-500 text-xs font-medium">
                          <span className="animate-pulse">Drop here</span>
                        </div>
                      </div>
                      <div 
                        data-faq-index={index}
                        className="transition-all duration-200 ease-out"
                        style={{ height: 0, opacity: 0, margin: 0, padding: 0, overflow: 'hidden' }}
                      />
                    </div>
                  );
                }

                // Otherwise hide the original dragged item while moving
                return (
                  <div 
                    key={index} 
                    data-faq-index={index}
                    className="transition-all duration-200 ease-out"
                    style={{ height: 0, opacity: 0, margin: 0, padding: 0, overflow: 'hidden' }}
                  />
                );
              }

              // Determine where to show placeholder and adjust visual indices
              if (draggedIndex < dropIndex) {
                // Dragging down: items between dragged and drop move up
                if (index === dropIndex) {
                  showPlaceholderAfter = true;
                }
                if (index > draggedIndex && index <= dropIndex) {
                  visualIndex = index - 1;
                }
              } else if (draggedIndex > dropIndex) {
                // Dragging up: items between drop and dragged move down
                if (index === dropIndex) {
                  showPlaceholderBefore = true;
                }
                if (index >= dropIndex && index < draggedIndex) {
                  visualIndex = index + 1;
                }
              } else {
                // Not moving - show placeholder at original position
                if (index === dropIndex) {
                  showPlaceholderBefore = true;
                }
              }
            }

            return (
              <div key={index}>
                {showPlaceholderBefore && (
                  <div
                    className="border-2 border-dashed border-emerald-400 rounded-lg bg-emerald-50/50 mb-2 transition-all duration-200 ease-out"
                    style={{ height: draggedItemRect?.height || 60 }}
                  >
                    <div className="flex items-center justify-center h-full text-emerald-500 text-xs font-medium">
                      <span className="animate-pulse">Drop here</span>
                    </div>
                  </div>
                )}
                <div
                  data-faq-index={index}
                  className={`border rounded-lg overflow-hidden transition-all duration-200 ease-out ${
                    expandedIndex === index ? "border-emerald-300 bg-emerald-50/30" : "border-gray-200 bg-white"
                  }`}
                  style={{
                    transform: isDragging && draggedIndex !== null && dropIndex !== null && index !== draggedIndex
                      ? `translateY(${visualIndex !== index ? (visualIndex > index ? -4 : 4) : 0}px)`
                      : 'translateY(0px)'
                  }}
                >
                  {/* Header / Question row */}
                  <div
                    className="flex items-center gap-2 px-3 py-2.5 cursor-pointer"
                    onClick={() => setExpandedIndex(expandedIndex === index ? null : index)}
                  >
                    <span className="w-5 h-5 flex items-center justify-center bg-emerald-100 text-emerald-700 rounded text-[10px] font-bold shrink-0">
                      {visualIndex + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      {disabled ? (
                        <p className="text-sm text-gray-900 font-medium truncate">
                          {faq.question || "Untitled question"}
                        </p>
                      ) : expandedIndex === index ? (
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) => updateFaq(index, "question", e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          placeholder="Enter question..."
                          className="w-full px-2 py-1 text-sm border border-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        />
                      ) : (
                        <p className="text-sm text-gray-900 font-medium truncate">
                          {faq.question || <span className="text-gray-400 italic">Enter question...</span>}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {!disabled && (
                        <>
                          <div
                            className="p-1 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing transition"
                            onMouseDown={(e) => handleMouseDown(e, index)}
                            title="Drag to reorder"
                          >
                            <FiMenu size={12} />
                          </div>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); removeFaq(index); }}
                            className="p-1 text-gray-400 hover:text-red-500 transition ml-1"
                          >
                            <FiTrash2 size={12} />
                          </button>
                        </>
                      )}
                      <FiChevronDown
                        size={14}
                        className={`text-gray-400 transition-transform ml-1 ${expandedIndex === index ? "rotate-180" : ""}`}
                      />
                    </div>
                  </div>

                  {/* Answer */}
                  {expandedIndex === index && (
                    <div className="px-3 pb-3 pt-1">
                      {disabled ? (
                        <p className="text-sm text-gray-600 pl-7">{faq.answer || "No answer provided"}</p>
                      ) : (
                        <textarea
                          value={faq.answer}
                          onChange={(e) => updateFaq(index, "answer", e.target.value)}
                          placeholder="Enter answer..."
                          rows={3}
                          className="w-full ml-7 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
                          style={{ width: "calc(100% - 1.75rem)" }}
                        />
                      )}
                    </div>
                  )}
                </div>
                {showPlaceholderAfter && (
                  <div
                    className="border-2 border-dashed border-emerald-400 rounded-lg bg-emerald-50/50 mt-2 transition-all duration-200 ease-out"
                    style={{ height: draggedItemRect?.height || 60 }}
                  >
                    <div className="flex items-center justify-center h-full text-emerald-500 text-xs font-medium">
                      <span className="animate-pulse">Drop here</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Ghost element that follows cursor during drag */}
          {isDragging && draggedIndex !== null && draggedItemRect && containerRef.current && (() => {
            const containerRect = containerRef.current.getBoundingClientRect();
            const draggedTop = currentY - (draggedItemRect.height / 2);
            
            // Clamp to container bounds
            const minTop = containerRect.top;
            const maxTop = containerRect.bottom - draggedItemRect.height;
            const clampedTop = Math.max(minTop, Math.min(maxTop, draggedTop));
            
            return (
            <div
              className="fixed pointer-events-none z-50 border-2 border-emerald-500 rounded-lg overflow-hidden shadow-2xl bg-white"
              style={{
                left: containerRect.left,
                top: clampedTop,
                width: draggedItemRect.width,
                opacity: 0.95,
                transition: 'opacity 150ms ease-out',
              }}
            >
              <div className="flex items-center gap-2 px-3 py-2.5 bg-emerald-50">
                <span className="w-5 h-5 flex items-center justify-center bg-emerald-500 text-white rounded text-[10px] font-bold shrink-0">
                  {(dropIndex ?? draggedIndex) + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 font-semibold truncate">
                    {faqs[draggedIndex]?.question || <span className="text-gray-400 italic">Enter question...</span>}
                  </p>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <div className="p-1 text-emerald-600">
                    <FiMenu size={12} />
                  </div>
                  <FiChevronDown size={14} className="text-gray-400 ml-1" />
                </div>
              </div>
              {expandedIndex === draggedIndex && faqs[draggedIndex]?.answer && (
                <div className="px-3 pb-3 pt-1 bg-white">
                  <p className="text-sm text-gray-600 pl-7 line-clamp-2">{faqs[draggedIndex].answer}</p>
                </div>
              )}
            </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
