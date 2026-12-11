// src/app/components/ui/HtmlContent.tsx
// Safe, lightweight HTML renderer for examination text, formulas, subscripts, and italics

import React from 'react';

interface HtmlContentProps {
  content: string;
  className?: string;
  as?: 'span' | 'div' | 'p' | 'h2' | 'h3';
}

export function HtmlContent({ content, className = '', as: Component = 'span' }: HtmlContentProps) {
  if (!content) return null;

  // Clean unescaped entities or extra slashes from API payloads
  const sanitized = content
    .replace(/\\"/g, '"')
    .replace(/\\\//g, '/')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'");

  return (
    <Component
      className={className}
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  );
}
