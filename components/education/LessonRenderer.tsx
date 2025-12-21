import React from 'react';
import ReactMarkdown from 'react-markdown';
import { EducationSection, EducationStyleId } from '../../types';
import { EDUCATION_STYLES } from '../../constants';

interface LessonRendererProps {
  data: EducationSection;
  moduleTitle: string;
  sectionNumber: number;
  styleId: EducationStyleId;
}

export const LessonRenderer: React.FC<LessonRendererProps> = ({ 
  data, 
  moduleTitle, 
  sectionNumber,
  styleId 
}) => {
  const styleConfig = EDUCATION_STYLES[styleId];

  return (
    <div className="w-[210mm] h-[297mm] bg-white text-black p-[15mm] mx-auto shadow-lg print:shadow-none print:m-0 flex flex-col relative overflow-hidden text-[11pt] leading-normal font-serif">
      {/* Header */}
      <header className="border-b-2 border-black pb-4 mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-sm uppercase tracking-widest text-gray-500 font-sans">{moduleTitle}</h2>
          <h1 className="text-2xl font-bold leading-tight">{sectionNumber}. {data.title}</h1>
        </div>
        <div className={`px-3 py-1 text-xs font-sans rounded-full ${styleConfig.color}`}>
            {styleConfig.name}
        </div>
      </header>

      {/* Learning Goal */}
      <div className="bg-gray-50 p-3 mb-6 border-l-4 border-academic-500 rounded-r text-sm italic font-sans">
        <strong>Learning Goal:</strong> {data.learning_goal}
      </div>

      <div className="flex-1 flex flex-col gap-6">
        
        {/* Main Visual */}
        {data.generatedImageUrl ? (
            <figure className="w-full h-48 bg-gray-100 rounded overflow-hidden relative border border-gray-200">
                <img 
                    src={data.generatedImageUrl} 
                    alt={data.visual_prompt} 
                    className="w-full h-full object-cover object-center"
                />
                <figcaption className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs p-2 text-center font-sans">
                    {data.figure_caption}
                </figcaption>
            </figure>
        ) : (
            <div className="w-full h-32 bg-gray-100 rounded flex items-center justify-center border border-dashed border-gray-300 text-gray-400 font-sans text-sm">
                [Visual Asset Pending]
            </div>
        )}

        {/* Content Blocks */}
        <div className="space-y-4">
            {data.content_blocks.map((block, idx) => (
                <div key={idx} className="content-block">
                    {block.block_type === 'theory' && (
                        <div className="prose prose-sm max-w-none">
                            <ReactMarkdown>{block.content}</ReactMarkdown>
                        </div>
                    )}
                    {block.block_type === 'example' && (
                        <div className="bg-blue-50 p-4 rounded border border-blue-100 text-sm font-sans">
                            <strong className="text-blue-800 block mb-1">Example:</strong>
                            <ReactMarkdown>{block.content}</ReactMarkdown>
                        </div>
                    )}
                    {block.block_type === 'code_snippet' && (
                        <pre className="bg-slate-800 text-slate-100 p-3 rounded text-xs font-mono overflow-x-auto">
                            <code>{block.content}</code>
                        </pre>
                    )}
                    {block.block_type === 'formula' && (
                        <div className="text-center py-2 font-serif text-lg italic bg-yellow-50 border-y border-yellow-200">
                            {block.content}
                        </div>
                    )}
                    {(block.block_type === 'historical_context' || block.block_type === 'critical_thinking') && (
                        <div className="border-l-2 border-gray-400 pl-4 italic text-gray-700">
                            <ReactMarkdown>{block.content}</ReactMarkdown>
                        </div>
                    )}
                </div>
            ))}
        </div>

        {/* Activities / Footer area */}
        <div className="mt-auto pt-4 border-t border-gray-200">
            <h3 className="text-sm font-bold uppercase tracking-wide mb-2 font-sans">Knowledge Check</h3>
            <div className="grid grid-cols-1 gap-3">
                {data.activities.slice(0, 2).map((activity, idx) => (
                    <div key={idx} className="text-sm bg-gray-50 p-2 rounded">
                        <span className="font-semibold text-academic-700 uppercase text-xs mr-2 font-sans">{activity.activity_type.replace('_', ' ')}</span>
                        <span>{activity.instruction}</span>
                    </div>
                ))}
            </div>
        </div>

      </div>

      {/* Footer Page Number */}
      <footer className="absolute bottom-[10mm] left-[15mm] right-[15mm] text-center text-xs text-gray-400 font-sans border-t pt-2">
        Page {sectionNumber} &bull; Academic Producer Generated Material
      </footer>
    </div>
  );
};
