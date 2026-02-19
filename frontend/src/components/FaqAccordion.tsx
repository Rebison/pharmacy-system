"use client";

import { useState } from "react";
import { FiChevronDown } from "react-icons/fi";

export interface FaqDisplayItem {
  question: string;
  answer: string;
}

interface FaqAccordionProps {
  faqs: FaqDisplayItem[];
}

export default function FaqAccordion({ faqs }: FaqAccordionProps) {
  const [openIndexes, setOpenIndexes] = useState<number[]>([]);

  if (!faqs || faqs.length === 0) return null;

  const toggleFaq = (index: number) => {
    setOpenIndexes(prev =>
      prev.includes(index)
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  return (
    <div className="space-y-2">
      {faqs.map((faq, index) => (
        <div
          key={index}
          className="border border-gray-100 rounded-lg overflow-hidden transition-all hover:border-gray-200"
        >
          <button
            type="button"
            onClick={() => toggleFaq(index)}
            className="w-full flex items-center justify-between px-4 py-3.5 text-left group"
          >
            <span className="text-sm font-medium text-gray-900 pr-4 group-hover:text-emerald-700 transition">
              {faq.question}
            </span>
            <FiChevronDown
              size={16}
              className={`shrink-0 text-gray-400 transition-transform duration-300 ${
                openIndexes.includes(index) ? "rotate-180 text-emerald-600" : ""
              }`}
            />
          </button>
          <div
            className={`overflow-hidden transition-all duration-300 ease-in-out ${
              openIndexes.includes(index) ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
            }`}
          >
            <div className="px-4 pb-4 pt-0">
              <div className="text-sm text-gray-600 leading-relaxed pl-0 border-l-2 border-emerald-200 ml-1">
                <div className="pl-3">
                  {faq.answer.split("\n").map((line, i) => (
                    <p key={i} className={i > 0 ? "mt-1.5" : ""}>{line}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
