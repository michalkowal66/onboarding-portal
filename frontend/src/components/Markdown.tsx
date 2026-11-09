import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/utils'

/**
 * Renderuje materiał modułu. react-markdown nie wstawia surowego HTML,
 * więc treść jest bezpieczna nawet przy złośliwym wpisie.
 */
export function Markdown({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn('prose prose-neutral max-w-none prose-img:rounded-lg prose-headings:scroll-mt-20', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children, ...props }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
              {children}
            </a>
          ),
          img: ({ src, alt, ...props }) => <img src={src} alt={alt ?? ''} loading="lazy" {...props} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
