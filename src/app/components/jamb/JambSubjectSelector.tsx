// src/app/components/jamb/JambSubjectSelector.tsx
// Screen 2: 15-Subject Combination Selector with Compulsory Course Mapping & Clean Names

import React, { useState, useMemo, useEffect, useRef } from "react";
import { JambSubjectIcon } from "./JambSubjectIcons";

interface JambSubjectSelectorProps {
  selectedSubjects: string[];
  onChangeSubjects: (subjects: string[]) => void;
  initialCourse?: string;
  onBack: () => void;
  onContinue: (chosenCourse: string) => void;
}

export const ALL_15_JAMB_SUBJECTS = [
  { slug: "english", name: "Use of English", required: true },
  { slug: "mathematics", name: "Mathematics" },
  { slug: "physics", name: "Physics" },
  { slug: "chemistry", name: "Chemistry" },
  { slug: "biology", name: "Biology" },
  { slug: "economics", name: "Economics" },
  { slug: "government", name: "Government" },
  { slug: "commerce", name: "Commerce" },
  { slug: "literature", name: "Literature-in-English" },
  { slug: "crk", name: "CRK" },
  { slug: "agric", name: "Agricultural Science" },
  { slug: "geography", name: "Geography" },
  { slug: "accounting", name: "Financial Accounting" },
  { slug: "history", name: "History" },
];

export const EXTENDED_JAMB_COURSES: Record<string, string[]> = {
  "Medicine & Surgery": ["english", "biology", "chemistry", "physics"],
  "Pharmacy": ["english", "biology", "chemistry", "physics"],
  "Nursing Science": ["english", "biology", "chemistry", "physics"],
  "Dentistry": ["english", "biology", "chemistry", "physics"],
  "Medical Laboratory Science": ["english", "biology", "chemistry", "physics"],
  "Physiotherapy": ["english", "biology", "chemistry", "physics"],
  "Anatomy": ["english", "biology", "chemistry", "physics"],
  "Physiology": ["english", "biology", "chemistry", "physics"],
  "Optometry": ["english", "biology", "chemistry", "physics"],
  "Radiography": ["english", "biology", "chemistry", "physics"],
  "Veterinary Medicine": ["english", "biology", "chemistry", "physics"],
  "Public Health": ["english", "biology", "chemistry", "physics"],
  "Computer Science": ["english", "mathematics", "physics", "chemistry"],
  "Software Engineering": ["english", "mathematics", "physics", "chemistry"],
  "Cybersecurity": ["english", "mathematics", "physics", "chemistry"],
  "Information Technology": ["english", "mathematics", "physics", "chemistry"],
  "Data Science": ["english", "mathematics", "physics", "economics"],
  "Mechanical Engineering": ["english", "mathematics", "physics", "chemistry"],
  "Electrical & Electronics Engineering": ["english", "mathematics", "physics", "chemistry"],
  "Civil Engineering": ["english", "mathematics", "physics", "chemistry"],
  "Chemical Engineering": ["english", "mathematics", "physics", "chemistry"],
  "Petroleum Engineering": ["english", "mathematics", "physics", "chemistry"],
  "Aerospace Engineering": ["english", "mathematics", "physics", "chemistry"],
  "Mechatronics Engineering": ["english", "mathematics", "physics", "chemistry"],
  "Agricultural Engineering": ["english", "mathematics", "physics", "chemistry"],
  "Architecture": ["english", "mathematics", "physics", "geography"],
  "Estate Management": ["english", "mathematics", "economics", "geography"],
  "Quantity Surveying": ["english", "mathematics", "physics", "geography"],
  "Urban & Regional Planning": ["english", "mathematics", "geography", "economics"],
  "Biochemistry": ["english", "biology", "chemistry", "physics"],
  "Microbiology": ["english", "biology", "chemistry", "physics"],
  "Industrial Chemistry": ["english", "chemistry", "mathematics", "physics"],
  "Pure & Applied Mathematics": ["english", "mathematics", "physics", "chemistry"],
  "Statistics": ["english", "mathematics", "physics", "economics"],
  "Physics & Astronomy": ["english", "physics", "mathematics", "chemistry"],
  "Geology": ["english", "chemistry", "physics", "geography"],
  "Agricultural Science": ["english", "agric", "biology", "chemistry"],
  "Food Science & Technology": ["english", "chemistry", "biology", "physics"],
  "Fisheries & Aquaculture": ["english", "biology", "chemistry", "agric"],
  "Forestry & Wildlife": ["english", "biology", "chemistry", "agric"],
  "Law": ["english", "literature", "government", "crk"],
  "Mass Communication": ["english", "literature", "government", "crk"],
  "English & Literary Studies": ["english", "literature", "government", "history"],
  "International Relations": ["english", "government", "history", "economics"],
  "History & Diplomatic Studies": ["english", "history", "government", "literature"],
  "Theatre Arts": ["english", "literature", "government", "crk"],
  "Linguistics": ["english", "literature", "government", "history"],
  "Philosophy": ["english", "government", "literature", "crk"],
  "Religious Studies (CRK)": ["english", "crk", "literature", "government"],
  "Accounting": ["english", "mathematics", "accounting", "economics"],
  "Economics": ["english", "mathematics", "economics", "government"],
  "Business Administration": ["english", "mathematics", "economics", "commerce"],
  "Banking & Finance": ["english", "mathematics", "economics", "accounting"],
  "Marketing": ["english", "mathematics", "economics", "commerce"],
  "Insurance": ["english", "mathematics", "economics", "commerce"],
  "Political Science": ["english", "government", "economics", "history"],
  "Public Administration": ["english", "government", "economics", "commerce"],
  "Psychology": ["english", "biology", "government", "economics"],
  "Sociology": ["english", "government", "economics", "history"],
  "Criminology & Security Studies": ["english", "government", "economics", "history"],
  "Geography": ["english", "geography", "mathematics", "economics"],
  "Education & Mathematics": ["english", "mathematics", "physics", "chemistry"],
  "Education & Physics": ["english", "physics", "mathematics", "chemistry"],
  "Education & Chemistry": ["english", "chemistry", "mathematics", "physics"],
  "Education & Biology": ["english", "biology", "chemistry", "physics"],
  "Education & English": ["english", "literature", "government", "crk"],
  "Education & Economics": ["english", "economics", "mathematics", "government"],
  "Library & Information Science": ["english", "literature", "government", "economics"],
  "Guidance & Counselling": ["english", "biology", "economics", "government"],
  "Human Kinetics & Health Education": ["english", "biology", "chemistry", "agric"],
  "Fine & Applied Arts": ["english", "literature", "history", "geography"],
  "Music": ["english", "literature", "history", "crk"],
  "French": ["english", "literature", "government", "history"],
  "Yoruba / Igbo / Hausa": ["english", "literature", "government", "history"],
  "Hospitality & Tourism": ["english", "geography", "economics", "commerce"],
  "Transport & Logistics": ["english", "mathematics", "economics", "geography"],
  "Entrepreneurship": ["english", "mathematics", "economics", "commerce"],
  "Industrial Relations": ["english", "economics", "government", "commerce"],
};

export function JambSubjectSelector({
  selectedSubjects,
  onChangeSubjects,
  initialCourse = "",
  onBack,
  onContinue,
}: JambSubjectSelectorProps) {
  const resolveValidCourse = (candidate?: string | null) => {
    const trimmed = (candidate || "").trim();
    return trimmed && EXTENDED_JAMB_COURSES[trimmed] ? trimmed : "";
  };

  const [selectedCourse, setSelectedCourse] = useState<string>(() => {
    return resolveValidCourse(initialCourse) || resolveValidCourse(localStorage.getItem("cg_jamb_course"));
  });
  const [courseQuery, setCourseQuery] = useState<string>(() => {
    return resolveValidCourse(initialCourse) || resolveValidCourse(localStorage.getItem("cg_jamb_course"));
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const comboboxRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (comboboxRef.current && !comboboxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const toggleSubject = (slug: string) => {
    if (slug === "english") return; // English is compulsory in JAMB UTME
    if (selectedSubjects.includes(slug)) {
      onChangeSubjects(selectedSubjects.filter((s) => s !== slug));
    } else {
      if (selectedSubjects.length >= 4) return;
      onChangeSubjects([...selectedSubjects, slug]);
    }
  };

  const handleMobileTap = (slug: string) => {
    if (expandedSlug !== slug) {
      setExpandedSlug(slug);
      return;
    }
    toggleSubject(slug);
  };

  const filteredCourses = useMemo(() => {
    const q = courseQuery.trim().toLowerCase();
    if (!q) return Object.keys(EXTENDED_JAMB_COURSES);
    return Object.keys(EXTENDED_JAMB_COURSES).filter((c) => c.toLowerCase().includes(q));
  }, [courseQuery]);

  const handleSelectCourse = (course: string) => {
    setSelectedCourse(course);
    setCourseQuery(course);
    setDropdownOpen(false);

    try {
      localStorage.setItem("cg_jamb_course", course);
    } catch {}

    const mappedSubjects = EXTENDED_JAMB_COURSES[course];
    if (mappedSubjects && mappedSubjects.length === 4) {
      onChangeSubjects([...mappedSubjects]);
    }
  };

  const hasValidCourse = Boolean(
    selectedCourse && EXTENDED_JAMB_COURSES[selectedCourse]
  );
  const isReady = hasValidCourse && selectedSubjects.length === 4;
  const remainingSubjects = 4 - selectedSubjects.length;

  return (
    <div className="w-full max-w-2xl mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-center min-h-[80vh]">
      <div className="bg-white rounded-xl border border-gray-200 p-6 md:p-8 space-y-6">
        {/* Clean Header */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-w-[44px] min-h-[44px] rounded-lg border border-gray-200 bg-white flex items-center justify-center text-[#111827] hover:bg-gray-50 transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#2F4EA2]"
            aria-label="Go back"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-[-0.02em]">Subject Combination</h2>
        </div>

        <div className="space-y-6">
          {/* Target Course Search */}
          <div ref={comboboxRef} className="relative space-y-2">
            <label htmlFor="jamb-course-combobox" className="text-xs font-bold text-gray-900 block">
              Course
            </label>

            <div className="relative">
              <input
                id="jamb-course-combobox"
                type="text"
                role="combobox"
                aria-expanded={dropdownOpen}
                aria-autocomplete="list"
                value={courseQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  const val = e.target.value;
                  setCourseQuery(val);
                  setDropdownOpen(true);
                  if (EXTENDED_JAMB_COURSES[val]) {
                    setSelectedCourse(val);
                    try {
                      localStorage.setItem("cg_jamb_course", val);
                    } catch {}
                  } else if (selectedCourse && val !== selectedCourse) {
                    setSelectedCourse("");
                  }
                }}
                placeholder="Search course..."
                className="w-full h-11 px-3.5 pr-10 rounded-lg border border-gray-300 bg-gray-50 text-xs font-semibold text-[#111827] outline-none focus-visible:ring-2 focus-visible:ring-[#2F4EA2]/50 focus:border-[#2F4EA2] focus:bg-white transition-colors duration-150"
              />
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-label="Toggle courses list"
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-gray-600 hover:text-gray-900 cursor-pointer"
              >
                ▾
              </button>
            </div>

            {dropdownOpen && (
              <div
                role="listbox"
                className="absolute left-0 right-0 top-full mt-1.5 max-h-56 overflow-y-auto rounded-lg border border-gray-200 bg-white z-50"
              >
                {filteredCourses.length === 0 ? (
                  <div className="p-3.5 text-xs text-gray-600 font-medium">No matching courses found.</div>
                ) : (
                  filteredCourses.map((course) => {
                    const isSelected = selectedCourse === course;
                    return (
                      <button
                        key={course}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelectCourse(course)}
                        className={`w-full px-4 py-3 text-left flex items-center justify-between cursor-pointer transition-colors duration-75 ${
                          isSelected
                            ? "bg-[#EEF2FC] text-[#2F4EA2]"
                            : "hover:bg-gray-50 text-[#111827]"
                        }`}
                      >
                        <span className={`text-xs ${isSelected ? "font-bold text-[#2F4EA2]" : "font-semibold text-gray-900"}`}>
                          {course}
                        </span>
                        {isSelected && (
                          <span className="text-xs font-bold text-[#2F4EA2]">✓</span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Subjects Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-gray-900">
                Subjects
              </label>
              <span className="text-xs font-bold tabular-nums text-gray-600">
                {selectedSubjects.length} / 4
              </span>
            </div>

            {/* Mobile: Icon-first expandable tiles */}
            <div className="flex sm:hidden flex-wrap gap-2">
              {ALL_15_JAMB_SUBJECTS.map((sub) => {
                const isSelected = selectedSubjects.includes(sub.slug);
                const isExpanded = expandedSlug === sub.slug;

                if (!isExpanded) {
                  return (
                    <button
                      key={sub.slug}
                      type="button"
                      onClick={() => handleMobileTap(sub.slug)}
                      title={sub.name}
                      aria-label={sub.name}
                      className={`w-11 h-11 rounded-lg flex items-center justify-center transition-colors duration-75 cursor-pointer ${
                        isSelected
                          ? "bg-[#2F4EA2] text-white"
                          : "bg-gray-50 border border-gray-200 text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      <JambSubjectIcon
                        slug={sub.slug}
                        className={`w-4 h-4 ${isSelected ? "text-white" : "text-gray-700"}`}
                      />
                    </button>
                  );
                }

                return (
                  <button
                    key={sub.slug}
                    type="button"
                    onClick={() => toggleSubject(sub.slug)}
                    className={`px-3.5 py-2.5 min-h-[44px] rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors duration-75 cursor-pointer ${
                      isSelected
                        ? "bg-[#2F4EA2] text-white"
                        : "bg-white border border-[#2F4EA2]/50 text-gray-800"
                    }`}
                  >
                    <JambSubjectIcon
                      slug={sub.slug}
                      className={`w-3.5 h-3.5 ${isSelected ? "text-blue-200" : "text-[#2F4EA2]"}`}
                    />
                    <span>{sub.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Desktop: Full icon + name pills */}
            <div className="hidden sm:flex flex-wrap gap-2">
              {ALL_15_JAMB_SUBJECTS.map((sub) => {
                const isSelected = selectedSubjects.includes(sub.slug);
                return (
                  <button
                    key={sub.slug}
                    type="button"
                    onClick={() => toggleSubject(sub.slug)}
                    className={`px-3.5 py-2.5 min-h-[44px] rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors duration-75 cursor-pointer ${
                      isSelected
                        ? "bg-[#2F4EA2] text-white"
                        : "bg-gray-50 border border-gray-200 text-gray-800 hover:bg-gray-100"
                    }`}
                  >
                    <JambSubjectIcon
                      slug={sub.slug}
                      className={`w-3.5 h-3.5 ${isSelected ? "text-white" : "text-gray-600"}`}
                    />
                    <span>{sub.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Button */}
          <button
            type="button"
            disabled={!isReady}
            onClick={() => {
              if (isReady && selectedCourse) {
                onContinue(selectedCourse);
              }
            }}
            className={`w-full h-12 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isReady
                ? "bg-[#2F4EA2] hover:bg-blue-800 text-white cursor-pointer active:scale-[0.98]"
                : "bg-gray-200 text-gray-500 border border-gray-300 cursor-not-allowed"
            }`}
          >
            <span>
              {!hasValidCourse
                ? "Select a course"
                : selectedSubjects.length !== 4
                ? "Select 4 subjects"
                : "Continue"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
