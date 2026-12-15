import Image from "next/image";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import { withBasePath } from "@/lib/site-path";

export function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="prose">
      <ReactMarkdown
        rehypePlugins={[rehypeHighlight]}
        components={{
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
