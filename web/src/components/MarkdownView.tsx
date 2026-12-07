import React from "react";

export interface MarkdownHeading {
  id: string;
  level: 1 | 2 | 3;
  text: string;
}

export function extractMarkdownHeadings(content: string): MarkdownHeading[] {
  const headings: MarkdownHeading[] = [];
  const blocks = content.split(/\n\n+/);
  blocks.forEach((block, idx) => {
    const trimmed = block.trim();
    if (trimmed.startsWith("### ")) {
      headings.push({ id: `sec-${idx}`, level: 3, text: trimmed.slice(4).trim() });
    } else if (trimmed.startsWith("## ")) {
      headings.push({ id: `sec-${idx}`, level: 2, text: trimmed.slice(3).trim() });
    } else if (trimmed.startsWith("# ")) {
      headings.push({ id: `sec-${idx}`, level: 1, text: trimmed.slice(2).trim() });
    }
  });
  return headings;
}

interface MarkdownViewProps {
  content: string;
}

/**
 * Lightweight, safe Markdown renderer for on-chain Gno articles.
 * Renders headings, lists, blockquotes, inline code, and paragraphs without dangerouslySetInnerHTML.
 */
export const MarkdownView: React.FC<MarkdownViewProps> = ({ content }) => {
  const blocks = content.split(/\n\n+/);

  const renderInline = (text: string): React.ReactNode[] => {
    const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("`") && part.endsWith("`")) {
        return <code key={i}>{part.slice(1, -1)}</code>;
      }
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-[var(--fg)]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="editorial-prose">
      {blocks.map((block, idx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith("### ")) {
          return <h3 id={`sec-${idx}`} className="scroll-mt-24" key={idx}>{trimmed.slice(4)}</h3>;
        }
        if (trimmed.startsWith("## ")) {
          return <h2 id={`sec-${idx}`} className="scroll-mt-24" key={idx}>{trimmed.slice(3)}</h2>;
        }
        if (trimmed.startsWith("# ")) {
          return <h1 id={`sec-${idx}`} className="scroll-mt-24" key={idx}>{trimmed.slice(2)}</h1>;
        }
        if (trimmed.startsWith("> ")) {
          return (
            <blockquote key={idx}>
              {renderInline(trimmed.replace(/^>\s?/gm, ""))}
            </blockquote>
          );
        }
        if (/^(- |\d+\. )/m.test(trimmed)) {
          const lines = trimmed.split("\n");
          const isOrdered = /^\d+\. /.test(lines[0]);
          const ListTag = isOrdered ? "ol" : "ul";
          return (
            <ListTag
              key={idx}
              className={`mb-5 space-y-2 pl-5 text-[var(--fg-body)] ${
                isOrdered ? "list-decimal" : "list-disc"
              }`}
            >
              {lines.map((line, li) => (
                <li key={li} className="leading-relaxed">
                  {renderInline(line.replace(/^(- |\d+\. )/, ""))}
                </li>
              ))}
            </ListTag>
          );
        }

        return <p key={idx}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
};
