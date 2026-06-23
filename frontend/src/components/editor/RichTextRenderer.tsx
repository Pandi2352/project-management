import { useEffect, useRef } from 'react';
import mermaid from 'mermaid';

mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
});

interface RichTextRendererProps {
  content: string;
  className?: string;
}

export function RichTextRenderer({ content, className = '' }: RichTextRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const processed = content.replace(
    /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g,
    (_, code) => `<div class="mermaid">${code.trim()}</div>`,
  );

  useEffect(() => {
    if (!containerRef.current) return;
    const mermaidBlocks = containerRef.current.querySelectorAll<HTMLElement>('.mermaid');
    if (mermaidBlocks.length === 0) return;
    mermaidBlocks.forEach((el) => {
      el.removeAttribute('data-processed');
    });
    mermaid.run({ nodes: mermaidBlocks as any }).catch(() => {});
  }, [processed]);

  return (
    <div
      ref={containerRef}
      className={`prose prose-sm max-w-none 
        [&_h2]:text-base [&_h2]:font-bold [&_h2]:mt-3 [&_h2]:mb-1.5
        [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:mt-2 [&_h3]:mb-1
        [&_p]:my-1
        [&_ul]:list-disc [&_ul]:pl-5
        [&_ol]:list-decimal [&_ol]:pl-5
        [&_blockquote]:border-l-4 [&_blockquote]:border-slate-300 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-slate-500
        [&_a]:text-primary [&_a]:underline
        [&_s]:line-through
        [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:rounded-md [&_pre]:p-3 [&_pre]:overflow-x-auto [&_pre]:text-xs [&_pre]:leading-relaxed [&_pre]:my-2
        [&_code]:text-[11px] [&_code]:font-mono
        [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit [&_pre_code]:text-xs
        [&_table]:w-full [&_table]:border-collapse [&_table]:my-2
        [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-50 [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-xs [&_th]:font-bold [&_th]:text-left
        [&_td]:border [&_td]:border-slate-300 [&_td]:px-3 [&_td]:py-1.5 [&_td]:text-xs
        [&_.mermaid]:my-4 [&_.mermaid]:flex [&_.mermaid]:justify-center
        ${className}`}
      dangerouslySetInnerHTML={{ __html: processed }}
    />
  );
}
