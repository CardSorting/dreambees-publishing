import React from 'react';
import ReactMarkdown from 'react-markdown';
import { EducationSection, EducationStyleId } from '../../types';

interface LessonRendererProps {
  data: EducationSection;
  moduleTitle: string;
  sectionNumber: number;
  styleId: EducationStyleId;
  isPdfExport?: boolean;
}

// Custom components for Markdown to ensure good typography and spacing
const MarkdownComponents: any = {
    p: (props: any) => <p className="mb-5 last:mb-0 leading-relaxed text-gray-800" {...props} />,
    strong: (props: any) => <strong className="font-bold text-gray-900" {...props} />,
    em: (props: any) => <em className="italic text-gray-800" {...props} />,
    ul: (props: any) => <ul className="list-disc pl-5 mb-5 space-y-2 marker:text-gray-400" {...props} />,
    ol: (props: any) => <ol className="list-decimal pl-5 mb-5 space-y-2 marker:text-gray-400" {...props} />,
    li: (props: any) => <li className="pl-1" {...props} />,
    h1: (props: any) => <h3 className="font-sans font-bold text-xl mt-8 mb-4 text-gray-900" {...props} />,
    h2: (props: any) => <h4 className="font-sans font-bold text-lg mt-6 mb-3 text-gray-900" {...props} />,
    h3: (props: any) => <h5 className="font-sans font-bold text-base mt-4 mb-2 text-gray-900" {...props} />,
    blockquote: (props: any) => <blockquote className="border-l-2 border-blue-200 pl-4 italic text-gray-600 my-6" {...props} />,
    code: ({node, inline, className, children, ...props}: any) => {
        return inline ? 
            <code className="bg-gray-100 px-1.5 py-0.5 rounded text-[0.9em] font-mono text-gray-700" {...props}>{children}</code> :
            <div className="bg-gray-50 rounded p-4 font-mono text-sm overflow-x-auto my-4 text-gray-800">{children}</div>
    },
};

export const LessonRenderer: React.FC<LessonRendererProps> = ({ 
  data, 
  moduleTitle, 
  sectionNumber,
  styleId,
  isPdfExport = false
}) => {
  // Helper classes based on mode
  const containerClass = isPdfExport 
    ? "w-full bg-white text-black p-0 mx-auto block" 
    : "w-[800px] min-h-[1100px] bg-white text-black mx-auto shadow-sm border border-gray-100 relative flex flex-col";

  const headerPadding = isPdfExport ? "pt-0 pb-8" : "pt-20 pb-12 px-16";
  const contentPadding = isPdfExport ? "pb-4" : "px-16 pb-24";
  const imageMargin = isPdfExport ? "mb-8" : "mb-12";
  const titleSize = isPdfExport ? "text-3xl mb-4" : "text-4xl mb-6";
  // Increased base text size slightly for better screen reading
  const textSize = isPdfExport ? "text-[12px] leading-relaxed" : "text-[18px] leading-8"; 
  const blockMargin = isPdfExport ? "my-6" : "my-10";

  const contentWrapperClass = isPdfExport 
    ? `block ${contentPadding}` 
    : `flex-1 flex flex-col ${contentPadding}`;

  return (
    <div className={containerClass}>
      {/* Header */}
      <header className={`${headerPadding} text-left break-inside-avoid`}>
        <div className="flex items-center gap-3 mb-8">
            <span className="text-[10px] font-bold tracking-[0.2em] text-gray-400 uppercase">
                {moduleTitle}
            </span>
            <span className="h-px w-8 bg-gray-200"></span>
            <span className="text-[10px] font-bold tracking-[0.2em] text-gray-400 uppercase">
                {sectionNumber.toString().padStart(2, '0')}
            </span>
        </div>
        
        <h1 className={`font-serif font-medium text-gray-900 leading-tight tracking-tight ${titleSize}`}>
          {data.title}
        </h1>
        
        <div className="text-gray-500 font-sans text-lg leading-relaxed mt-4 max-w-2xl">
            {data.learning_goal}
        </div>
      </header>

      {/* Content Area */}
      <div className={contentWrapperClass}>
        
        {/* Main Visual */}
        {data.generatedImageUrl && (
            <div className={`w-full ${imageMargin} break-inside-avoid`}>
                <div className={`${isPdfExport ? 'max-h-[220px]' : 'max-h-[450px]'} flex items-start justify-center overflow-hidden rounded-sm mb-3`}>
                    <img 
                        src={data.generatedImageUrl} 
                        alt={data.visual_prompt} 
                        className="w-full h-full object-contain"
                    />
                </div>
                <div className={`font-medium text-gray-400 text-center uppercase tracking-widest ${isPdfExport ? 'text-[9px]' : 'text-[10px]'}`}>
                    Fig 1.1 — {data.figure_caption}
                </div>
            </div>
        )}

        {/* Content Blocks */}
        <div className="space-y-2">
            {data.content_blocks.map((block, idx) => (
                <div key={idx} className="break-inside-avoid">
                    {block.block_type === 'theory' && (
                        <div className={`font-serif text-gray-800 ${textSize}`}>
                            <ReactMarkdown components={MarkdownComponents}>{block.content}</ReactMarkdown>
                        </div>
                    )}
                    
                    {block.block_type === 'example' && (
                        <div className={`bg-slate-50 rounded-xl p-8 ${blockMargin}`}>
                            <div className="flex items-center gap-2 mb-4">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                                <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Example</span>
                            </div>
                            <div className={`text-slate-800 font-sans leading-relaxed ${isPdfExport ? 'text-sm' : 'text-[16px]'}`}>
                                <ReactMarkdown components={MarkdownComponents}>{block.content}</ReactMarkdown>
                            </div>
                        </div>
                    )}

                    {block.block_type === 'code_snippet' && (
                        <div className={`bg-gray-900 rounded-lg overflow-hidden ${blockMargin} shadow-sm`}>
                             <div className={`font-mono text-gray-100 leading-relaxed whitespace-pre-wrap ${isPdfExport ? 'p-4 text-xs' : 'p-6 text-sm'}`}>
                                {block.content}
                             </div>
                        </div>
                    )}
                </div>
            ))}
        </div>

      </div>

      {/* Footer */}
      <footer className="h-20 border-t border-gray-100 flex items-center justify-between px-16 text-gray-300 text-[10px] font-bold uppercase tracking-widest shrink-0 print:mt-8 break-inside-avoid">
        <span>Academic Producer</span>
        <span>Page {sectionNumber}</span>
      </footer>
    </div>
  );
};