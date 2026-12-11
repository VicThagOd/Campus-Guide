import { useState } from "react";
import { TbChevronDown } from "react-icons/tb";

export interface FaqItem {
  id?: string;
  question: string;
  answer: string;
}

interface FaqListProps {
  items: FaqItem[];
  defaultOpenIndex?: number | null;
}

export function FaqList({ items, defaultOpenIndex = null }: FaqListProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(defaultOpenIndex);

  return (
    <div className="space-y-3">
      {items.map((faq, index) => {
        const open = openIdx === index;
        return (
          <div
            key={faq.id || faq.question}
            className="overflow-hidden rounded-xl border border-[#BFC3C6] bg-white"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : index)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors duration-150 hover:bg-gray-50 cursor-pointer"
              aria-expanded={open}
            >
              <span className="text-sm font-semibold text-[#111827]">{faq.question}</span>
              <span className="shrink-0">
                <TbChevronDown
                  size={18}
                  color="#2F4EA2"
                  style={{
                    transform: open ? "rotate(180deg)" : "rotate(0deg)",
                    transition: "transform 150ms",
                  }}
                />
              </span>
            </button>
            <div
              className="grid transition-all duration-150"
              style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
            >
              <div className="overflow-hidden">
                <p className="border-t border-gray-100 px-5 pb-4 pt-3 text-sm leading-relaxed text-[#6B7280]">
                  {faq.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
