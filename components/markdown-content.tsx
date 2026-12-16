import Image from "next/image";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { withBasePath } from "@/lib/site-path";

export type MarkdownHeading = {
  id: string;
  level: number;
  text: string;
};

function headingSlug(value: string) {
  return value
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]*>/g, "")
    .replace(/[*_~]/g, "")
    .trim()
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || "section";
}

export function getMarkdownHeadings(content: string, prefix: string): MarkdownHeading[] {
  const slugs = new Map<string, number>();
  const headings: MarkdownHeading[] = [];
  const pattern = /^(#{1,4})[ \t]+(.+?)[ \t]*#*[ \t]*$/gm;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(content))) {
    const text = match[2]
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/<[^>]*>/g, "")
      .replace(/[*_~]/g, "")
      .trim();
    const baseSlug = headingSlug(text);
    const duplicateCount = slugs.get(baseSlug) ?? 0;
    slugs.set(baseSlug, duplicateCount + 1);
    headings.push({
      id: `${prefix}-${baseSlug}${duplicateCount ? `-${duplicateCount}` : ""}`,
      level: match[1].length,
      text,
    });
  }

  return headings;
}

export function MarkdownContent({
  content,
  idPrefix = "markdown",
}: {
  content: string;
  idPrefix?: string;
}) {
  const headings = getMarkdownHeadings(content, idPrefix);
  let headingIndex = 0;
  const nextHeadingId = () => headings[headingIndex++]?.id;

  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          h1: ({ children }) => <h1 id={nextHeadingId()}>{children}</h1>,
          h2: ({ children }) => <h2 id={nextHeadingId()}>{children}</h2>,
          h3: ({ children }) => <h3 id={nextHeadingId()}>{children}</h3>,
          h4: ({ children }) => <h4 id={nextHeadingId()}>{children}</h4>,
          a: ({ href, children }) => {
            const isExternal = /^https?:\/\//i.test(href ?? "");
            return (
              <a
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
              >
                {children}
              </a>
            );
          },
          img: ({ src, alt }) => {
            if (
              typeof src !== "string" ||
              (!src.startsWith("/") && !/^https:\/\//i.test(src))
            ) return null;
            return (
              <Image
                src={withBasePath(src)}
                alt={alt ?? ""}
                width={1200}
                height={800}
                sizes="(max-width: 720px) 100vw, 720px"
                loading="lazy"
                unoptimized
              />
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
