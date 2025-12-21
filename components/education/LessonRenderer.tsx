import React from 'react';
import ReactMarkdown from 'react-markdown';
import { EducationSection, EducationStyleId } from '../../types';
import { EDUCATION_STYLES } from '../../constants';
import { Lightbulb, History, Terminal, Sigma, BrainCircuit, Info, MessageCircle } from 'lucide-react';

interface LessonRendererProps {
  data: EducationSection;
  moduleTitle: string;
  sectionNumber: number;
  styleId: EducationStyleId;
  isPdfExport?: boolean;
}

export const LessonRenderer: React.FC<LessonRendererProps> = ({ 
  data, 
  moduleTitle, 
  sectionNumber,
  styleId,
  isPdfExport = false
}) => {
  const styleConfig = EDUCATION_STYLES[styleId];

  // Helper classes based on mode
  // For PDF: Use block layout instead of flex to ensure standard browser pagination works correctly.
  // We use break-before-page on specific sections to control flow.
  const containerClass = isPdfExport 
    ? "w-[210mm] min-h-[297mm] bg-white text-black p-0 mx-auto relative block print:block print:overflow-visible" 
    : "w-[800px] min-h-[1100px] bg-white text-black mx-auto shadow-xl relative flex flex-col";

  const headerPadding = isPdfExport ? "pt-8 pb-6 px-14" : "pt-16 pb-10 px-14";
  const contentPadding = isPdfExport ? "px-14 pb-12" : "px-14 pb-20";
  const imageMargin = isPdfExport ? "mb-6" : "mb-14";
  const titleSize = isPdfExport ? "text-3xl mb-4" : "text-5xl mb-8";
  const textSize = isPdfExport ? "text-[15px] leading-7" : "text-[17px] leading-8";
  const blockMargin = isPdfExport ? "my-4" : "my-8";
  const paddingStandard = isPdfExport ? "p-4" : "p-6";

  // Content wrapper styles
  const contentWrapperClass = isPdfExport 
    ? `block ${contentPadding}` 
    : `flex-1 flex flex-col ${contentPadding}`;

  return (
    <div className={containerClass}>
      {/* Header */}
      <header className={`${headerPadding} flex flex-col items-center text-center border-b border-slate-100`}>
        <div className="text-[11px] font-bold tracking-[0.25em] text-slate-400 uppercase mb-4">
          {moduleTitle} • Section {sectionNumber}
        </div>
        <h1 className={`font-serif font-bold text-black leading-tight tracking-tight ${titleSize}`}>
          {data.title}
        </h1>
        <div className={`bg-slate-50/80 rounded-xl flex gap-3 items-center border border-slate-100 text-left ${paddingStandard} max-w-2xl w-full`}>
            <Info className="w-5 h-5 text-blue-500 shrink-0" />
            <div className="text-sm text-slate-600 font-medium italic leading-relaxed">
                <strong className="text-slate-900 not-italic">Learning Goal:</strong> {data.learning_goal}
            </div>
        </div>
      </header>

      {/* Content Area */}
      <div className={contentWrapperClass}>
        
        {/* Main Visual */}
        <div className={`w-full rounded-xl overflow-hidden bg-slate-50 border border-slate-100 shadow-sm group relative ${imageMargin} break-inside-avoid`}>
            {data.generatedImageUrl ? (
                <>
                    <div className={`${isPdfExport ? 'max-h-[280px] p-8' : 'max-h-[500px] p-12'} flex items-center justify-center bg-white`}>
                        <img 
                            src={data.generatedImageUrl} 
                            alt={data.visual_prompt} 
                            className="w-full h-full object-contain"
                        />
                    </div>
                    <figcaption className={`bg-slate-50 border-t border-slate-100 text-center ${isPdfExport ? 'p-2' : 'p-4'}`}>
                        <div className={`font-medium text-slate-600 flex items-center justify-center gap-2 ${isPdfExport ? 'text-[10px]' : 'text-xs'}`}>
                            <span className="font-bold text-slate-900 bg-slate-200 px-2 py-0.5 rounded">Fig 1.1</span>
                            {data.figure_caption}
                        </div>
                    </figcaption>
                </>
            ) : (
                <div className="h-48 flex items-center justify-center text-slate-300 text-sm font-medium italic">
                    [Visual Asset Generation Pending]
                </div>
            )}
        </div>

        {/* Content Blocks */}
        <div className="space-y-4">
            {data.content_blocks.map((block, idx) => (
                <div key={idx}>
                    {block.block_type === 'theory' && (
                        <div className={`text-gray-900 text-left font-serif ${textSize}`}>
                            <ReactMarkdown>{block.content}</ReactMarkdown>
                        </div>
                    )}
                    
                    {block.block_type === 'example' && (
                        <div className={`break-inside-avoid rounded-xl bg-blue-50/50 border border-blue-100 overflow-hidden shadow-sm ${blockMargin}`}>
                            <div className={`bg-blue-100/50 flex items-center gap-2 border-b border-blue-100 ${isPdfExport ? 'px-4 py-2' : 'px-6 py-3'}`}>
                                <div className="bg-blue-500 text-white p-1 rounded-md">
                                    <Lightbulb className="w-3 h-3" />
                                </div>
                                <span className="text-xs font-bold uppercase tracking-widest text-blue-700">Example</span>
                            </div>
                            <div className={`text-gray-800 font-sans leading-relaxed ${isPdfExport ? 'p-4 text-sm' : 'p-6 text-[15px]'}`}>
                                <ReactMarkdown>{block.content}</ReactMarkdown>
                            </div>
                        </div>
                    )}

                    {block.block_type === 'historical_context' && (
                        <div className={`break-inside-avoid rounded-xl bg-amber-50 border border-amber-100 overflow-hidden shadow-sm ${blockMargin} p-6 relative`}>
                            <div className="flex items-start gap-4">
                                <div className="bg-amber-200 text-amber-800 rounded-lg p-2 shrink-0">
                                    <History className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="text-xs font-bold uppercase tracking-widest text-amber-800 mb-2">Historical Context</div>
                                    <div className={`text-amber-900/90 font-serif leading-relaxed italic ${isPdfExport ? 'text-sm' : 'text-[15px]'}`}>
                                        <ReactMarkdown>{block.content}</ReactMarkdown>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {block.block_type === 'code_snippet' && (
                        <div className={`break-inside-avoid rounded-lg bg-slate-900 border border-slate-800 overflow-hidden shadow-md ${blockMargin}`}>
                             <div className={`bg-slate-950 flex items-center gap-2 border-b border-slate-800 ${isPdfExport ? 'px-3 py-1.5' : 'px-4 py-2'}`}>
                                <div className="flex gap-1.5">
                                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/20"></div>
                                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20"></div>
                                    <div className="w-2.5 h-2.5 rounded-full bg-green-500/20"></div>
                                </div>
                                <span className="ml-auto text-xs font-mono text-slate-500">code</span>
                             </div>
                             <div className={`font-mono text-emerald-50 leading-relaxed whitespace-pre-wrap ${isPdfExport ? 'p-4 text-xs' : 'p-6 text-sm'}`}>
                                {block.content}
                             </div>
                        </div>
                    )}

                    {block.block_type === 'formula' && (
                        <div className={`break-inside-avoid flex justify-center ${blockMargin}`}>
                            <div className={`bg-white rounded-xl border-2 border-slate-100 shadow-[4px_4px_0px_rgba(0,0,0,0.05)] min-w-[60%] text-center relative px-8 py-6`}>
                                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white border border-slate-200 px-3 py-1 rounded-full text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                    <Sigma className="w-3 h-3" /> Formula
                                </div>
                                <div className={`font-serif font-bold text-gray-900 tracking-wide ${isPdfExport ? 'text-xl' : 'text-2xl'}`}>
                                    {block.content}
                                </div>
                            </div>
                        </div>
                    )}

                    {block.block_type === 'critical_thinking' && (
                         <div className={`break-inside-avoid bg-emerald-50/30 rounded-xl border-l-4 border-emerald-500 ${blockMargin} ${isPdfExport ? 'p-4' : 'p-8'}`}>
                            <div className="flex items-center gap-2 text-sm font-bold text-emerald-800 mb-3 uppercase tracking-wide">
                                <BrainCircuit className="w-4 h-4" /> Critical Analysis
                            </div>
                            <div className={`text-gray-800 italic font-medium leading-relaxed ${isPdfExport ? 'text-sm' : 'text-[15px]'}`}>
                                <ReactMarkdown>{block.content}</ReactMarkdown>
                            </div>
                         </div>
                    )}

                    {/* Fallback for others */}
                    {block.block_type === 'diagram_desc' && (
                         <div className="text-gray-500 italic text-sm p-4 border border-dashed border-gray-300 rounded text-center">
                            Diagram Description: {block.content}
                         </div>
                    )}
                </div>
            ))}
        </div>

        {/* Activities Area - Force page break before if exporting to PDF */}
        {data.activities.length > 0 && (
            <div className={`border-t-2 border-slate-100 mt-8 pt-6 break-inside-avoid ${isPdfExport ? 'break-before-page' : ''}`}>
                 <div className="flex items-center gap-4 mb-4">
                    <div className="h-px bg-slate-200 w-16"></div>
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Knowledge Check</h3>
                 </div>
                 <div className="grid grid-cols-1 gap-4">
                    {data.activities.slice(0, isPdfExport ? 10 : 10).map((activity, idx) => (
                        <div key={idx} className={`bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex gap-4 items-start break-inside-avoid`}>
                            <div className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                                {idx + 1}
                            </div>
                            <div>
                                <div className="text-xs font-bold text-blue-600 uppercase tracking-wide mb-1">
                                    {activity.activity_type.replace('_', ' ')}
                                </div>
                                <p className="text-sm text-slate-700 font-medium">{activity.instruction}</p>
                            </div>
                        </div>
                    ))}
                 </div>
            </div>
        )}

      </div>

      {/* Footer */}
      <footer className="h-16 border-t border-slate-100 flex items-center justify-between px-14 bg-slate-50/50 text-slate-400 text-xs font-bold uppercase tracking-widest shrink-0 print:mt-8 break-inside-avoid">
        <span>Academic Producer</span>
        <span>Page {sectionNumber}</span>
      </footer>
    </div>
  );
};