import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

interface MarkdownRenderProps {
  content: string;
  className?: string;
}

export function MarkdownRender({ content, className = '' }: MarkdownRenderProps) {
  return (
    <div className={`prose prose-sm max-w-none ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          // 自定义链接样式
          a: ({ node, ...props }) => (
            <a 
              {...props} 
              className="text-blue-600 hover:text-blue-800 underline" 
              target="_blank" 
              rel="noopener noreferrer"
            />
          ),
          // 自定义代码块样式
          code: ({ node, inline, ...props }: any) => (
            inline ? (
              <code {...props} className="bg-gray-100 px-1 py-0.5 rounded text-sm" />
            ) : (
              <pre className="bg-gray-100 p-3 rounded overflow-x-auto">
                <code {...props} className="text-sm" />
              </pre>
            )
          ),
          // 自定义列表样式
          ul: ({ node, ...props }) => (
            <ul {...props} className="list-disc pl-5 space-y-1" />
          ),
          ol: ({ node, ...props }) => (
            <ol {...props} className="list-decimal pl-5 space-y-1" />
          ),
          // 自定义段落样式
          p: ({ node, ...props }) => (
            <p {...props} className="mb-2 last:mb-0" />
          ),
          // 自定义标题样式
          h1: ({ node, ...props }) => (
            <h1 {...props} className="text-xl font-bold mb-2" />
          ),
          h2: ({ node, ...props }) => (
            <h2 {...props} className="text-lg font-bold mb-2" />
          ),
          h3: ({ node, ...props }) => (
            <h3 {...props} className="text-base font-bold mb-1" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
