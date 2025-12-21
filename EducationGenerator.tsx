import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, Layers, Image as ImageIcon, Printer, Plus, Trash2, Check, Loader2, Play, ChevronRight, FileText, Upload, X, CheckCircle2, RefreshCw, Download, Copy } from 'lucide-react';
import { Button } from './components/ui/Button';
import { EducationState, Chapter, Subsection, EducationStyleId } from './types';
import { EDUCATION_STYLES } from './constants';
import { generateSectionContent, generateSectionImage } from './services/gemini';
import { LessonRenderer } from './components/education/LessonRenderer';

const STEPS = [
  { id: 'curriculum', label: 'Curriculum', icon: BookOpen },
  { id: 'pedagogy', label: 'Pedagogy', icon: Layers },
  { id: 'materials', label: 'Materials', icon: ImageIcon },
  { id: 'publisher', label: 'Publisher', icon: Printer },
];

const MOCK_INITIAL_STATE: EducationState = {
  metadata: {
    title: 'Introduction to React Patterns',
    subject: 'Computer Science',
    targetAudience: 'Intermediate Developers',
    difficultyLevel: 'Intermediate',
  },
  chapters: [
    {
      id: 'c1',
      title: 'Component Design',
      subsections: [
        { id: 's1', title: 'Composition vs Inheritance', content_summary: 'Explain why React prefers composition.' },
        { id: 's2', title: 'Container/Presentational Pattern', content_summary: 'Separate logic from UI.' }
      ]
    }
  ],
  selectedStyleId: 'textbook',
  images: [],
  activeSectionId: null,
  processingState: { isGenerating: false, currentStep: '', error: null }
};

const EXAMPLE_JSON_TEMPLATE = `{
  "metadata": {
    "title": "Introduction to React Patterns",
    "subject": "Computer Science",
    "targetAudience": "Intermediate Developers",
    "difficultyLevel": "Intermediate"
  },
  "chapters": [
    {
      "title": "Chapter Name",
      "subsections": [
        { "title": "Topic Title", "content": "Summary..." }
      ]
    }
  ]
}`;

export default function EducationGenerator() {
  const [currentStep, setCurrentStep] = useState(0);
  const [state, setState] = useState<EducationState>(MOCK_INITIAL_STATE);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  
  // Import Modal State
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // -- Handlers for Step 1: Curriculum --
  const updateMetadata = (field: string, value: string) => {
    setState(prev => ({ ...prev, metadata: { ...prev.metadata, [field]: value } }));
  };

  const addChapter = () => {
    setState(prev => ({
      ...prev,
      chapters: [...prev.chapters, { id: crypto.randomUUID(), title: 'New Chapter', subsections: [] }]
    }));
  };

  const addSubsection = (chapterId: string) => {
    setState(prev => ({
      ...prev,
      chapters: prev.chapters.map(c => 
        c.id === chapterId 
          ? { ...c, subsections: [...c.subsections, { id: crypto.randomUUID(), title: 'New Topic', content_summary: '' }] }
          : c
      )
    }));
  };

  const updateSubsection = (chapterId: string, subId: string, field: keyof Subsection, value: any) => {
    setState(prev => ({
      ...prev,
      chapters: prev.chapters.map(c => 
        c.id === chapterId 
          ? { ...c, subsections: c.subsections.map(s => s.id === subId ? { ...s, [field]: value } : s) }
          : c
      )
    }));
  };
  
  const processImport = () => {
    try {
        if (!importText.trim()) return;
        const json = JSON.parse(importText);
        
        let newChapters: Chapter[] = [];
        let newMetadata = { ...state.metadata };

        const parseChaptersList = (list: any[]) => {
             return list.map((c: any) => ({
                id: crypto.randomUUID(),
                title: c.title || "Untitled Chapter",
                subsections: (c.subsections || []).map((s: any) => ({
                    id: crypto.randomUUID(),
                    title: s.title || "Untitled Topic",
                    content_summary: s.content || s.content_summary || ""
                }))
            }));
        };

        if (Array.isArray(json)) {
             // Legacy support: Array of chapters
             newChapters = parseChaptersList(json);
        } else if (typeof json === 'object' && json !== null) {
            // New format: Object with metadata and chapters
            const metaSource = json.metadata || json;
            
            if (metaSource.title) newMetadata.title = metaSource.title;
            if (metaSource.subject) newMetadata.subject = metaSource.subject;
            if (metaSource.targetAudience) newMetadata.targetAudience = metaSource.targetAudience;
            if (metaSource.difficultyLevel) newMetadata.difficultyLevel = metaSource.difficultyLevel;

            if (json.chapters && Array.isArray(json.chapters)) {
                newChapters = parseChaptersList(json.chapters);
            }
        } else {
             throw new Error("Invalid JSON structure. Must be an array of chapters or an object with metadata/chapters.");
        }

        setState(prev => ({
            ...prev,
            metadata: newMetadata,
            chapters: newChapters.length > 0 ? newChapters : prev.chapters
        }));
        setShowImportModal(false);
        setImportText('');
    } catch (e: any) {
        alert("Import failed: " + e.message);
    }
  };

  // -- Handlers for Step 2: Pedagogy --
  const selectStyle = (id: EducationStyleId) => {
    setState(prev => ({ ...prev, selectedStyleId: id }));
  };

  // -- Handlers for Step 4: Generation --
  const handleGenerateSection = async (chapterId: string, subsectionId: string) => {
    const chapter = state.chapters.find(c => c.id === chapterId);
    const sub = chapter?.subsections.find(s => s.id === subsectionId);
    
    if (!chapter || !sub) return;

    setState(prev => ({
      ...prev,
      activeSectionId: subsectionId,
      processingState: { isGenerating: true, currentStep: 'Generating content...', error: null }
    }));

    try {
      // 1. Generate Content
      const content = await generateSectionContent(
        sub.title,
        sub.content_summary,
        EDUCATION_STYLES[state.selectedStyleId].systemInstruction,
        {
            courseTitle: state.metadata.title,
            subject: state.metadata.subject,
            targetAudience: state.metadata.targetAudience,
            difficultyLevel: state.metadata.difficultyLevel
        },
        state.images
      );

      // Save content first
      setState(prev => ({
        ...prev,
        processingState: { ...prev.processingState, currentStep: 'Generating diagram...' },
        chapters: prev.chapters.map(c => 
          c.id === chapterId 
            ? { 
                ...c, 
                subsections: c.subsections.map(s => 
                  s.id === subsectionId ? { ...s, generatedContent: content } : s
                ) 
              }
            : c
        )
      }));

      // 2. Generate Image
      const imageUrl = await generateSectionImage(
          content.visual_prompt + ` Style: ${EDUCATION_STYLES[state.selectedStyleId].name}`
      );

      // Save image
      setState(prev => ({
        ...prev,
        processingState: { isGenerating: false, currentStep: '', error: null },
        chapters: prev.chapters.map(c => 
          c.id === chapterId 
            ? { 
                ...c, 
                subsections: c.subsections.map(s => 
                  s.id === subsectionId ? { 
                      ...s, 
                      generatedContent: { ...content, generatedImageUrl: imageUrl } 
                  } : s
                ) 
              }
            : c
        )
      }));

    } catch (e: any) {
      setState(prev => ({
        ...prev,
        processingState: { isGenerating: false, currentStep: '', error: e.message || 'Error occurred' }
      }));
    }
  };

  const safePrint = () => {
      // Trigger PDF export flow instead of window.print()
      setIsExportingPdf(true);
  };

  // Effect to trigger html2pdf when isExportingPdf is true and ref is ready
  useEffect(() => {
      if (isExportingPdf && printRef.current) {
          // Allow a brief timeout for React to fully render the hidden view
          const timer = setTimeout(() => {
              const element = printRef.current;
              const opt = {
                  margin: 10,
                  filename: `${state.metadata.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'course'}.pdf`,
                  image: { type: 'jpeg', quality: 0.98 },
                  html2canvas: { scale: 2, useCORS: true, logging: false },
                  jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
              };

              // Use global html2pdf from script tag
              const worker = (window as any).html2pdf;
              
              if (typeof worker === 'function') {
                  worker().set(opt).from(element).save()
                      .then(() => setIsExportingPdf(false))
                      .catch((err: any) => {
                          console.error("PDF Export Error:", err);
                          alert("Failed to export PDF. Check console for details.");
                          setIsExportingPdf(false);
                      });
              } else {
                  console.error("html2pdf library not loaded globally");
                  alert("PDF Library not loaded. Please refresh.");
                  setIsExportingPdf(false);
              }
          }, 500);
          
          return () => clearTimeout(timer);
      }
  }, [isExportingPdf, state.metadata.title]);

  // Auto Advance Logic
  useEffect(() => {
    if (autoAdvance && !state.processingState.isGenerating && state.activeSectionId) {
       // Find next section
       let foundCurrent = false;
       let nextSub: { cId: string, sId: string } | null = null;
       
       for (const c of state.chapters) {
         for (const s of c.subsections) {
            if (foundCurrent && !s.generatedContent) {
                nextSub = { cId: c.id, sId: s.id };
                break;
            }
            if (s.id === state.activeSectionId) foundCurrent = true;
         }
         if (nextSub) break;
       }

       if (nextSub) {
         handleGenerateSection(nextSub.cId, nextSub.sId);
       } else {
         setAutoAdvance(false);
       }
    }
  }, [state.processingState.isGenerating, state.activeSectionId, autoAdvance]);


  // -- Render Helpers --
  const renderStepContent = () => {
    switch(currentStep) {
      case 0: return (
        <div className="bg-white rounded-xl shadow-lg border border-blue-100 animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden flex flex-col md:flex-row min-h-[600px] max-w-6xl mx-auto">
          {/* Left Pane (Metadata) */}
          <div className="flex-1 p-8 md:p-10 border-b md:border-b-0 md:border-r border-blue-100 flex flex-col bg-white">
            <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mb-6 shadow-md">
                <BookOpen className="text-white w-6 h-6" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-gray-900 mb-6">Course Metadata</h2>
            
            <div className="space-y-6 flex-1">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Course Title</label>
                <input 
                  value={state.metadata.title}
                  onChange={(e) => updateMetadata('title', e.target.value)}
                  className="w-full p-4 bg-blue-50/50 border border-blue-100 rounded-lg focus:ring-2 focus:ring-blue-200 focus:bg-white transition-all font-serif text-xl placeholder:text-blue-200 outline-none text-gray-900"
                  placeholder="e.g. Advanced Astrophysics"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Subject Area</label>
                <input 
                  value={state.metadata.subject}
                  onChange={(e) => updateMetadata('subject', e.target.value)}
                  className="w-full p-3 bg-white border border-blue-100 rounded-lg focus:ring-2 focus:ring-blue-200 outline-none font-sans text-sm"
                  placeholder="e.g. Physics"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Target Audience</label>
                    <input 
                        value={state.metadata.targetAudience}
                        onChange={(e) => updateMetadata('targetAudience', e.target.value)}
                        className="w-full p-3 bg-white border border-blue-100 rounded-lg focus:ring-2 focus:ring-blue-200 outline-none font-sans text-sm"
                        placeholder="e.g. Undergraduates"
                    />
                 </div>
                 <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Difficulty</label>
                    <select 
                        value={state.metadata.difficultyLevel}
                        onChange={(e) => updateMetadata('difficultyLevel', e.target.value)}
                        className="w-full p-3 bg-white border border-blue-100 rounded-lg focus:ring-2 focus:ring-blue-200 outline-none font-sans text-sm h-[46px]"
                    >
                        <option>Beginner</option>
                        <option>Intermediate</option>
                        <option>Advanced</option>
                    </select>
                 </div>
              </div>
            </div>
            
            <div className="mt-8 pt-6 border-t border-gray-100 flex gap-3">
                 <Button onClick={() => setShowImportModal(true)} size="sm" variant="outline" className="w-full"><Upload className="w-4 h-4 mr-2"/> Import JSON</Button>
            </div>
          </div>

          {/* Right Pane (Chapters) */}
          <div className="w-full md:w-[600px] bg-slate-50 p-8 flex flex-col border-l border-blue-100 overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">Curriculum Outline</h2>
              <Button onClick={addChapter} size="sm" variant="primary"><Plus className="w-4 h-4 mr-2"/> Add Module</Button>
            </div>
            
            <div className="space-y-6">
              {state.chapters.map((chapter, cIdx) => (
                <div key={chapter.id} className="bg-white border border-blue-100 shadow-sm rounded-lg overflow-hidden group hover:border-blue-200 transition-colors">
                  <div className="p-4 border-b border-blue-50 bg-blue-50/30 flex items-center gap-3">
                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-bold uppercase">Mod {cIdx + 1}</span>
                    <input 
                      value={chapter.title}
                      className="bg-transparent font-serif font-bold text-gray-800 focus:outline-none flex-1 placeholder:text-gray-300"
                      placeholder="Module Title"
                      onChange={(e) => {
                        const newChapters = [...state.chapters];
                        newChapters[cIdx].title = e.target.value;
                        setState(prev => ({ ...prev, chapters: newChapters }));
                      }}
                    />
                    <Button onClick={() => addSubsection(chapter.id)} size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-full"><Plus className="w-4 h-4 text-blue-600"/></Button>
                  </div>
                  <div className="p-4 space-y-3">
                    {chapter.subsections.map((sub, sIdx) => (
                      <div key={sub.id} className="pl-3 border-l-2 border-blue-200 space-y-2">
                          <div className="flex items-center gap-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-blue-400"></div>
                             <input 
                                value={sub.title}
                                placeholder="Topic Title"
                                onChange={(e) => updateSubsection(chapter.id, sub.id, 'title', e.target.value)}
                                className="block w-full font-medium text-gray-900 focus:outline-none border-b border-transparent focus:border-blue-200 placeholder-gray-400 text-sm py-1"
                              />
                          </div>
                          <div className="pl-3.5 relative">
                             <textarea
                                value={sub.content_summary}
                                placeholder="Briefly describe learning objectives..."
                                onChange={(e) => updateSubsection(chapter.id, sub.id, 'content_summary', e.target.value)}
                                className="w-full text-xs font-mono bg-slate-50 border border-slate-200 rounded px-3 py-2 focus:ring-1 focus:ring-blue-300 focus:border-blue-300 outline-none resize-y min-h-[60px]"
                                rows={2}
                              />
                              <div className={`text-[10px] text-right mt-1 ${sub.content_summary.length > 500 ? 'text-amber-600 font-bold' : 'text-slate-400'}`}>
                                {sub.content_summary.length}/500 chars
                              </div>
                          </div>
                      </div>
                    ))}
                    {chapter.subsections.length === 0 && (
                        <div className="text-center py-4 text-slate-400 text-xs italic">No topics added yet</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
      case 1: return (
        <div className="bg-white p-8 rounded-xl shadow-sm border border-blue-100 animate-in fade-in slide-in-from-right-4 duration-300 max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-serif font-bold text-gray-900 mb-2">Select Pedagogical Style</h2>
            <p className="text-slate-500">Choose the instructional framework for your content generation.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(Object.entries(EDUCATION_STYLES) as [EducationStyleId, typeof EDUCATION_STYLES.textbook][]).map(([id, style]) => (
              <div 
                key={id}
                onClick={() => selectStyle(id)}
                className={`cursor-pointer p-6 rounded-xl border-2 transition-all duration-200 hover:scale-[1.02] ${state.selectedStyleId === id ? 'border-blue-500 bg-blue-50 shadow-md' : 'border-gray-100 hover:border-blue-200 hover:bg-slate-50'}`}
              >
                <div className={`h-32 rounded-lg mb-6 ${style.color} flex items-center justify-center`}>
                    <Layers className="w-10 h-10 opacity-60 text-current"/>
                </div>
                <h3 className="font-bold text-lg mb-2 text-gray-900">{style.name}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{style.description}</p>
              </div>
            ))}
          </div>
        </div>
      );
      case 2: return (
        <div className="bg-white p-8 rounded-xl shadow-sm border border-blue-100 animate-in fade-in slide-in-from-right-4 duration-300 max-w-4xl mx-auto">
            <div className="text-center mb-8">
                <h2 className="text-2xl font-serif font-bold text-gray-900">Reference Materials</h2>
                <p className="text-slate-500 mt-2">Upload diagrams, charts, or source material to ground the AI.</p>
            </div>

            <div className="border-2 border-dashed border-gray-300 rounded-xl h-64 flex flex-col items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-50 transition-colors relative mb-8">
                <input 
                    type="file" 
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                        if (e.target.files) {
                            const files = Array.from(e.target.files);
                            files.forEach(file => {
                                const reader = new FileReader();
                                reader.onloadend = () => {
                                    setState(prev => ({ ...prev, images: [...prev.images, reader.result as string] }));
                                };
                                reader.readAsDataURL(file as Blob);
                            });
                        }
                    }}
                />
                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4 text-blue-500">
                    <Upload className="w-8 h-8" />
                </div>
                <p className="font-medium text-gray-900">Click to upload or drag and drop</p>
                <p className="text-sm text-gray-500 mt-1">SVG, PNG, JPG (max. 5MB)</p>
            </div>

            {state.images.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {state.images.map((img, i) => (
                        <div key={i} className="relative group aspect-square rounded-lg overflow-hidden shadow-sm border border-gray-200">
                            <img src={img} className="w-full h-full object-cover" />
                            <button 
                                onClick={() => setState(prev => ({ ...prev, images: prev.images.filter((_, idx) => idx !== i)}))}
                                className="absolute top-2 right-2 bg-white text-red-500 rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-50"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
      );
      case 3: return (
        <div className="max-w-7xl mx-auto animate-in zoom-in-95 duration-500 h-[calc(100vh-140px)] flex gap-6">
          {/* Sidebar */}
          <div className="w-80 shrink-0 bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-blue-50">
                <h3 className="font-bold text-blue-900">Generation Queue</h3>
                <div className="flex items-center gap-2 mt-3">
                    <Button 
                        size="sm" 
                        variant={autoAdvance ? 'danger' : 'primary'} 
                        className="w-full shadow-sm"
                        onClick={() => {
                            if (autoAdvance) setAutoAdvance(false);
                            else {
                                setAutoAdvance(true);
                                // Trigger first available
                                const c = state.chapters[0];
                                const s = c.subsections[0];
                                if (!s.generatedContent) handleGenerateSection(c.id, s.id);
                            }
                        }}
                    >
                        {autoAdvance ? 'Pause Auto-Gen' : 'Generate All'}
                    </Button>
                </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 space-y-4 custom-scrollbar">
                {state.chapters.map((chapter, cIdx) => (
                    <div key={chapter.id}>
                        <div className="px-3 py-2 text-xs font-bold text-blue-600 uppercase tracking-widest sticky top-0 bg-white z-10 flex items-center justify-between border-b border-gray-50 mb-1">
                            Module {cIdx + 1}
                            <span className="bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded text-[10px]">{chapter.subsections.filter(s => s.generatedContent).length}/{chapter.subsections.length}</span>
                        </div>
                        <div className="space-y-1 px-1">
                            {chapter.subsections.map((sub, sIdx) => {
                                const isGenerating = state.activeSectionId === sub.id && state.processingState.isGenerating;
                                const isDone = !!sub.generatedContent;
                                const isActive = state.activeSectionId === sub.id;

                                return (
                                    <button
                                        key={sub.id}
                                        onClick={() => setState(prev => ({ ...prev, activeSectionId: sub.id }))}
                                        className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-all flex items-center justify-between group ${isActive ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-gray-100 text-gray-600'}`}
                                    >
                                        <div className="flex items-center gap-3 truncate">
                                            {isGenerating ? <Loader2 className={`w-4 h-4 animate-spin ${isActive ? 'text-blue-200' : 'text-blue-500'}`} /> : 
                                             isDone ? <CheckCircle2 className={`w-4 h-4 ${isActive ? 'text-blue-200' : 'text-green-500'}`} /> :
                                             <div className={`w-4 h-4 rounded-full border-2 ${isActive ? 'border-blue-400' : 'border-gray-200'}`} />}
                                            <span className="truncate w-36 font-medium">{sub.title}</span>
                                        </div>
                                        {(!isDone && !isGenerating) && (
                                            <div 
                                                className={`opacity-0 group-hover:opacity-100 p-1 rounded ${isActive ? 'hover:bg-blue-500' : 'hover:bg-gray-200'}`}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleGenerateSection(chapter.id, sub.id);
                                                }}
                                            >
                                                <Play className="w-3 h-3 fill-current" />
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
          </div>

          {/* Preview Area */}
          <div className="flex-1 bg-gray-100 rounded-xl border border-gray-200 overflow-hidden flex flex-col relative shadow-inner">
            {/* Toolbar */}
            <div className="bg-white p-4 border-b border-gray-200 flex items-center justify-between shrink-0 shadow-sm z-10">
                <div className="flex items-center gap-2">
                     <span className="text-sm font-bold text-gray-500 uppercase tracking-wider">Preview</span>
                </div>
                <div className="flex gap-2">
                     <Button 
                        variant="secondary" 
                        size="sm"
                        disabled={!state.activeSectionId || !state.chapters.some(c => c.subsections.some(s => s.id === state.activeSectionId && s.generatedContent))}
                        onClick={() => {
                            const c = state.chapters.find(ch => ch.subsections.some(s => s.id === state.activeSectionId));
                            if (c) handleGenerateSection(c.id, state.activeSectionId!);
                        }}
                     >
                        <RefreshCw className="w-3 h-3 mr-2" /> Regenerate
                     </Button>
                     <Button size="sm" onClick={safePrint} isLoading={isExportingPdf}>
                        <Download className="w-3 h-3 mr-2" /> Export PDF
                     </Button>
                </div>
            </div>

            {/* Viewport */}
            <div className="flex-1 overflow-y-auto p-8 flex justify-center custom-scrollbar">
                {state.activeSectionId ? (
                    (() => {
                        // Find active section
                        let activeSub: Subsection | undefined;
                        let activeChapterTitle = '';
                        let subIndex = 0;
                        
                        state.chapters.forEach(c => {
                            const s = c.subsections.find(sub => sub.id === state.activeSectionId);
                            if (s) {
                                activeSub = s;
                                activeChapterTitle = c.title;
                                subIndex = c.subsections.indexOf(s) + 1;
                            }
                        });

                        if (state.processingState.isGenerating && state.activeSectionId === activeSub?.id && !activeSub?.generatedContent) {
                            return (
                                <div className="flex flex-col items-center justify-center h-full text-blue-600">
                                    <div className="bg-blue-50 p-8 rounded-full mb-6 animate-pulse">
                                        <Loader2 className="w-12 h-12 animate-spin text-blue-500"/>
                                    </div>
                                    <h3 className="text-xl font-bold mb-2">{state.processingState.currentStep}</h3>
                                    <p className="text-slate-500">Generating academic content via Gemini AI...</p>
                                </div>
                            );
                        }

                        if (activeSub?.generatedContent) {
                            return (
                                <div className="scale-[0.85] origin-top">
                                    <LessonRenderer 
                                        data={activeSub.generatedContent} 
                                        moduleTitle={activeChapterTitle}
                                        sectionNumber={subIndex}
                                        styleId={state.selectedStyleId}
                                        isPdfExport={false}
                                    />
                                </div>
                            );
                        }
                        
                        return (
                             <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mb-6 opacity-50">
                                    <FileText className="w-10 h-10 text-gray-500"/>
                                </div>
                                <h3 className="text-lg font-medium text-gray-900 mb-2">No Content Generated</h3>
                                <p className="text-sm text-gray-500 mb-6 max-w-xs text-center">This section has not been generated yet. Click the button below to start.</p>
                                <Button onClick={() => {
                                    const c = state.chapters.find(ch => ch.subsections.some(s => s.id === state.activeSectionId));
                                    if (c) handleGenerateSection(c.id, state.activeSectionId!);
                                }}>Generate Content</Button>
                            </div>
                        );

                    })()
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400">
                        <p>Select a section from the sidebar to preview</p>
                    </div>
                )}
            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-50 no-print backdrop-blur-md bg-white/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="bg-gray-900 text-white p-1.5 rounded-lg shadow-sm">
                  <BookOpen className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold font-serif text-gray-900 tracking-tight">Academic Producer</span>
            </div>
            
            {/* Step Indicator */}
            {currentStep < 3 && (
                <div className="hidden md:flex items-center">
                    <div className="flex items-center relative">
                        {/* Progress Line */}
                        <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gray-100 -z-10 w-full transform -translate-y-1/2"></div>
                        
                        {STEPS.map((step, idx) => {
                            const isActive = currentStep === idx;
                            const isCompleted = currentStep > idx;
                            
                            return (
                                <div key={step.id} className="flex items-center px-4">
                                    <div className={`
                                        flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold border-2 transition-all duration-300
                                        ${isActive ? 'bg-blue-600 border-blue-600 text-white shadow-blue-200 shadow-lg scale-110' : 
                                          isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' : 
                                          'bg-white border-gray-200 text-gray-400'}
                                    `}>
                                        {isCompleted ? <Check className="w-4 h-4" /> : idx + 1}
                                    </div>
                                    <span className={`ml-2 text-xs font-bold uppercase tracking-wider ${isActive ? 'text-blue-900' : 'text-gray-400'}`}>
                                        {step.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
            
            <div className="flex items-center space-x-4">
               {state.processingState.isGenerating && (
                   <span className="text-sm text-blue-600 font-bold bg-blue-50 px-3 py-1 rounded-full animate-pulse flex items-center">
                       <Loader2 className="w-3 h-3 mr-2 animate-spin"/> Processing
                   </span>
               )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 no-print min-h-[calc(100vh-64px)] flex flex-col">
        {renderStepContent()}
        
        {/* Navigation Footer */}
        {currentStep < 3 && (
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 shadow-lg z-40">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <Button 
                        variant="ghost" 
                        disabled={currentStep === 0}
                        onClick={() => setCurrentStep(prev => prev - 1)}
                    >
                        Back
                    </Button>
                    <div className="flex gap-2">
                        <span className="text-xs font-bold uppercase tracking-widest text-gray-400 self-center hidden sm:block">Step {currentStep + 1} of 4</span>
                    </div>
                    <Button 
                        onClick={() => setCurrentStep(prev => prev + 1)}
                        className="shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
                    >
                        Next Step <ChevronRight className="w-4 h-4 ml-2"/>
                    </Button>
                </div>
            </div>
        )}
      </main>

      {/* Export View Container - rendered off-screen or visible during export */}
      {isExportingPdf && (
        <div className="fixed inset-0 z-[200] bg-white overflow-auto flex justify-center pt-8 pointer-events-none">
            <div ref={printRef} className="w-fit bg-white">
                {state.chapters.map((chapter, cIdx) => (
                    <div key={chapter.id}>
                        {chapter.subsections.map((sub, sIdx) => (
                            sub.generatedContent && (
                                <div key={sub.id} style={{ pageBreakAfter: 'always', marginBottom: '20px' }}>
                                    <LessonRenderer 
                                        data={sub.generatedContent} 
                                        moduleTitle={chapter.title} 
                                        sectionNumber={sIdx + 1}
                                        styleId={state.selectedStyleId}
                                        isPdfExport={true}
                                    />
                                </div>
                            )
                        ))}
                    </div>
                ))}
            </div>
            {/* Loading Overlay for Export */}
            <div className="fixed inset-0 bg-white/90 z-[201] flex flex-col items-center justify-center">
                <Loader2 className="w-12 h-12 animate-spin text-blue-600 mb-4"/>
                <h3 className="text-xl font-bold text-gray-900">Generating PDF...</h3>
                <p className="text-gray-500">Please wait while we assemble your document.</p>
            </div>
        </div>
      )}
      
      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-200">
                <div className="p-6 border-b border-gray-200 flex justify-between items-center rounded-t-xl bg-gray-50">
                    <h3 className="font-bold text-lg text-gray-900 flex items-center">
                        <div className="bg-blue-100 p-2 rounded-lg mr-3 text-blue-600">
                            <Upload className="w-5 h-5"/>
                        </div>
                        Import Curriculum
                    </h3>
                    <button onClick={() => setShowImportModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <X className="w-6 h-6"/>
                    </button>
                </div>
                
                <div className="p-8 flex-1 overflow-y-auto">
                    <div className="mb-6 bg-blue-50 text-blue-800 text-sm p-4 rounded-lg border border-blue-100 leading-relaxed">
                        <div className="flex justify-between items-start mb-2">
                            <strong className="block text-blue-900">Instructions:</strong>
                            <button 
                                onClick={() => setImportText(EXAMPLE_JSON_TEMPLATE)}
                                className="text-xs flex items-center gap-1 bg-white border border-blue-200 px-2 py-1 rounded hover:bg-blue-50 text-blue-700 font-bold transition-colors"
                            >
                                <Copy className="w-3 h-3"/> Paste Example Template
                            </button>
                        </div>
                        Paste a valid JSON object including metadata and chapters.
                    </div>
                    
                    <textarea 
                        className="w-full h-64 border border-gray-300 rounded-lg p-4 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none shadow-inner bg-slate-50"
                        placeholder="Paste JSON here..."
                        value={importText}
                        onChange={(e) => setImportText(e.target.value)}
                    />
                </div>

                <div className="p-6 border-t border-gray-200 bg-gray-50 rounded-b-xl flex justify-between items-center">
                    <div>
                        <input 
                            type="file" 
                            accept=".json" 
                            className="hidden" 
                            ref={fileInputRef}
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    const reader = new FileReader();
                                    reader.onload = (ev) => setImportText(ev.target?.result as string || '');
                                    reader.readAsText(file);
                                }
                            }}
                        />
                        <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                            Load from File
                        </Button>
                    </div>
                    <div className="flex gap-3">
                        <Button variant="ghost" onClick={() => setShowImportModal(false)}>Cancel</Button>
                        <Button onClick={processImport} className="shadow-md">Import Curriculum</Button>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}