import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/utils'

/**
 * Renderuje materiał modułu. react-markdown nie wstawia surowego HTML,
 * więc treść jest bezpieczna nawet przy złośliwym wpisie.
 * Nagłówki są obniżone o jeden poziom (# → h2), bo strona ma już własny tytuł h1.
 */
export function Markdown({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn('prose prose-neutral max-w-none prose-img:rounded-lg prose-headings:scroll-mt-20', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node: _n, ...props }) => <h2 {...props} />,
          h2: ({ node: _n, ...props }) => <h3 {...props} />,
          h3: ({ node: _n, ...props }) => <h4 {...props} />,
          h4: ({ node: _n, ...props }) => <h5 {...props} />,
          h5: ({ node: _n, ...props }) => <h6 {...props} />,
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
