import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, Layers, Image as ImageIcon, Printer, Plus, Trash2, Check, Loader2, Play, ChevronRight, FileText, Upload, X } from 'lucide-react';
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

export default function EducationGenerator() {
  const [currentStep, setCurrentStep] = useState(0);
  const [state, setState] = useState<EducationState>(MOCK_INITIAL_STATE);
  const [autoAdvance, setAutoAdvance] = useState(false);
  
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
        if (!Array.isArray(json)) throw new Error("Root must be an array of chapters");

        const newChapters: Chapter[] = json.map((c: any) => ({
            id: crypto.randomUUID(),
            title: c.title || "Untitled Chapter",
            subsections: (c.subsections || []).map((s: any) => ({
                id: crypto.randomUUID(),
                title: s.title || "Untitled Topic",
                content_summary: s.content || s.content_summary || ""
            }))
        }));

        setState(prev => ({
            ...prev,
            chapters: newChapters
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
        <div className="space-y-8 max-w-4xl mx-auto pb-20">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h2 className="text-xl font-bold mb-4 text-academic-900">Course Metadata</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Course Title</label>
                <input 
                  value={state.metadata.title}
                  onChange={(e) => updateMetadata('title', e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-academic-500 focus:ring-academic-500 sm:text-sm border p-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Subject</label>
                <input 
                  value={state.metadata.subject}
                  onChange={(e) => updateMetadata('subject', e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-academic-500 focus:ring-academic-500 sm:text-sm border p-2"
                />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-academic-900">Chapters & Modules</h2>
              <div className="flex gap-2">
                  <Button onClick={() => setShowImportModal(true)} size="sm" variant="outline"><Upload className="w-4 h-4 mr-2"/> Import JSON</Button>
                  <Button onClick={addChapter} size="sm" variant="secondary"><Plus className="w-4 h-4 mr-2"/> Add Chapter</Button>
              </div>
            </div>
            
            <div className="space-y-6">
              {state.chapters.map((chapter, cIdx) => (
                <div key={chapter.id} className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="bg-gray-50 p-4 border-b border-gray-200 flex items-center gap-4">
                    <span className="font-serif font-bold text-gray-400">CH {cIdx + 1}</span>
                    <input 
                      value={chapter.title}
                      className="bg-transparent font-semibold text-gray-800 focus:outline-none flex-1"
                      onChange={(e) => {
                        const newChapters = [...state.chapters];
                        newChapters[cIdx].title = e.target.value;
                        setState(prev => ({ ...prev, chapters: newChapters }));
                      }}
                    />
                    <Button onClick={() => addSubsection(chapter.id)} size="sm" variant="ghost"><Plus className="w-3 h-3 mr-1"/> Topic</Button>
                  </div>
                  <div className="p-4 space-y-3">
                    {chapter.subsections.map((sub, sIdx) => (
                      <div key={sub.id} className="flex gap-4 items-start pl-4 border-l-2 border-academic-200">
                        <div className="flex-1 space-y-2">
                          <input 
                            value={sub.title}
                            placeholder="Topic Title"
                            onChange={(e) => updateSubsection(chapter.id, sub.id, 'title', e.target.value)}
                            className="block w-full font-medium text-gray-900 focus:outline-none border-b border-transparent focus:border-academic-300 placeholder-gray-400"
                          />
                          <textarea
                            value={sub.content_summary}
                            placeholder="Briefly describe what this section should cover..."
                            onChange={(e) => updateSubsection(chapter.id, sub.id, 'content_summary', e.target.value)}
                            className="block w-full text-sm text-gray-600 focus:outline-none bg-gray-50 p-2 rounded resize-none"
                            rows={2}
                          />
                          <div className={`text-xs text-right ${sub.content_summary.length > 500 ? 'text-red-500' : 'text-gray-400'}`}>
                            {sub.content_summary.length} chars (keep brief)
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
      case 1: return (
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold mb-6 text-center font-serif">Select Pedagogical Style</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(Object.entries(EDUCATION_STYLES) as [EducationStyleId, typeof EDUCATION_STYLES.textbook][]).map(([id, style]) => (
              <div 
                key={id}
                onClick={() => selectStyle(id)}
                className={`cursor-pointer p-6 rounded-xl border-2 transition-all ${state.selectedStyleId === id ? 'border-academic-600 shadow-md bg-academic-50' : 'border-gray-200 hover:border-academic-300'}`}
              >
                <div className={`h-24 rounded-lg mb-4 ${style.color} flex items-center justify-center`}>
                    <Layers className="w-8 h-8 opacity-50"/>
                </div>
                <h3 className="font-bold text-lg mb-2">{style.name}</h3>
                <p className="text-sm text-gray-600">{style.description}</p>
              </div>
            ))}
          </div>
        </div>
      );
      case 2: return (
        <div className="max-w-2xl mx-auto text-center py-12">
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-12 bg-gray-50">
                <ImageIcon className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900">Reference Materials</h3>
                <p className="text-gray-500 mt-2 mb-6">Upload diagrams or charts to help the AI understand specific visual concepts.</p>
                <input 
                    type="file" 
                    className="block w-full text-sm text-slate-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-academic-50 file:text-academic-700
                    hover:file:bg-academic-100"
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
                <div className="grid grid-cols-4 gap-4 mt-6">
                    {state.images.map((img, i) => (
                        <div key={i} className="relative h-20 w-20 rounded overflow-hidden border">
                            <img src={img} className="w-full h-full object-cover" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
      );
      case 3: return (
        <div className="flex h-[calc(100vh-140px)] gap-6">
          {/* Sidebar */}
          <div className="w-80 flex flex-col bg-white border border-gray-200 rounded-lg overflow-hidden shrink-0">
            <div className="p-4 border-b bg-gray-50">
                <h3 className="font-bold text-gray-700">Course Outline</h3>
                <div className="flex items-center gap-2 mt-2">
                    <Button 
                        size="sm" 
                        variant={autoAdvance ? 'danger' : 'primary'} 
                        className="w-full"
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
                        {autoAdvance ? 'Stop Auto-Gen' : 'Auto-Generate All'}
                    </Button>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-4">
                {state.chapters.map((chapter, cIdx) => (
                    <div key={chapter.id}>
                        <div className="text-xs font-bold text-gray-400 uppercase mb-1 px-2">Module {cIdx + 1}</div>
                        <div className="space-y-1">
                            {chapter.subsections.map((sub, sIdx) => {
                                const isGenerating = state.activeSectionId === sub.id && state.processingState.isGenerating;
                                const isDone = !!sub.generatedContent;
                                const isActive = state.activeSectionId === sub.id;

                                return (
                                    <button
                                        key={sub.id}
                                        onClick={() => setState(prev => ({ ...prev, activeSectionId: sub.id }))}
                                        className={`w-full text-left p-2 rounded flex items-center justify-between group ${isActive ? 'bg-academic-50 text-academic-700' : 'hover:bg-gray-50'}`}
                                    >
                                        <div className="flex items-center gap-2 truncate">
                                            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin text-academic-500" /> : 
                                             isDone ? <Check className="w-4 h-4 text-green-500" /> :
                                             <div className="w-4 h-4 rounded-full border-2 border-gray-300" />}
                                            <span className="text-sm truncate w-40">{sub.title}</span>
                                        </div>
                                        {(!isDone && !isGenerating) && (
                                            <div 
                                                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 rounded"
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
          <div className="flex-1 bg-gray-100 rounded-lg border border-gray-200 overflow-y-auto p-8 relative flex flex-col items-center">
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
                            <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                <Loader2 className="w-12 h-12 animate-spin mb-4 text-academic-500"/>
                                <p>{state.processingState.currentStep}</p>
                            </div>
                        );
                    }

                    if (activeSub?.generatedContent) {
                        return (
                            <>
                                <div className="print-container mb-8">
                                    <LessonRenderer 
                                        data={activeSub.generatedContent} 
                                        moduleTitle={activeChapterTitle}
                                        sectionNumber={subIndex}
                                        styleId={state.selectedStyleId}
                                    />
                                </div>
                                <div className="fixed bottom-8 right-8 flex gap-4 no-print">
                                    <Button onClick={() => window.print()} className="shadow-xl">
                                        <Printer className="w-4 h-4 mr-2" /> Print to PDF
                                    </Button>
                                    <Button 
                                        variant="secondary" 
                                        onClick={() => handleGenerateSection(state.chapters.find(c => c.subsections.some(s => s.id === state.activeSectionId))!.id, state.activeSectionId!)}
                                        className="shadow-xl"
                                    >
                                        Regenerate
                                    </Button>
                                </div>
                            </>
                        );
                    }
                    
                    return (
                         <div className="flex flex-col items-center justify-center h-full text-gray-400">
                            <FileText className="w-16 h-16 mb-4 opacity-20"/>
                            <p>Content not generated yet.</p>
                            <Button className="mt-4" onClick={() => {
                                const c = state.chapters.find(ch => ch.subsections.some(s => s.id === state.activeSectionId));
                                if (c) handleGenerateSection(c.id, state.activeSectionId!);
                            }}>Generate Content</Button>
                        </div>
                    );

                })()
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <p>Select a section to preview</p>
                </div>
            )}
          </div>
        </div>
      );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-50 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <BookOpen className="h-8 w-8 text-academic-600" />
              <span className="ml-2 text-xl font-bold font-serif text-gray-900">Academic Producer</span>
            </div>
            {/* Step Indicator */}
            {currentStep < 3 && (
                <div className="flex items-center space-x-8">
                {STEPS.map((step, idx) => (
                    <div key={step.id} className={`flex items-center ${currentStep === idx ? 'text-academic-600' : 'text-gray-400'}`}>
                    <step.icon className="w-5 h-5 mr-2" />
                    <span className="text-sm font-medium hidden md:block">{step.label}</span>
                    </div>
                ))}
                </div>
            )}
            
            <div className="flex items-center space-x-4">
               {state.processingState.isGenerating && (
                   <span className="text-sm text-academic-600 animate-pulse flex items-center">
                       <Loader2 className="w-4 h-4 mr-2 animate-spin"/> Processing...
                   </span>
               )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 no-print min-h-[calc(100vh-64px)]">
        {renderStepContent()}
        
        {/* Navigation Footer */}
        {currentStep < 3 && (
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4">
                <div className="max-w-7xl mx-auto flex justify-between">
                    <Button 
                        variant="ghost" 
                        disabled={currentStep === 0}
                        onClick={() => setCurrentStep(prev => prev - 1)}
                    >
                        Back
                    </Button>
                    <Button 
                        onClick={() => setCurrentStep(prev => prev + 1)}
                    >
                        Next Step <ChevronRight className="w-4 h-4 ml-2"/>
                    </Button>
                </div>
            </div>
        )}
      </main>

      {/* Print View Container - only visible when printing */}
      <div className="print-only">
         {/* We can iterate all sections that have content for a full course print */}
         {state.chapters.map((chapter, cIdx) => (
            <div key={chapter.id}>
                {chapter.subsections.map((sub, sIdx) => (
                    sub.generatedContent && (
                        <div key={sub.id} style={{ pageBreakAfter: 'always' }}>
                             <LessonRenderer 
                                data={sub.generatedContent} 
                                moduleTitle={chapter.title} 
                                sectionNumber={sIdx + 1}
                                styleId={state.selectedStyleId}
                             />
                        </div>
                    )
                ))}
            </div>
         ))}
      </div>
      
      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full flex flex-col max-h-[80vh]">
                <div className="p-4 border-b flex justify-between items-center bg-gray-50 rounded-t-xl">
                    <h3 className="font-bold text-lg text-gray-800 flex items-center">
                        <Upload className="w-5 h-5 mr-2 text-academic-600"/> Import Curriculum
                    </h3>
                    <button onClick={() => setShowImportModal(false)} className="text-gray-400 hover:text-gray-600">
                        <X className="w-6 h-6"/>
                    </button>
                </div>
                
                <div className="p-6 flex-1 overflow-y-auto">
                    <div className="mb-4 bg-blue-50 text-blue-800 text-sm p-3 rounded border border-blue-100">
                        Paste a JSON array of chapters. Example:
                        <pre className="mt-2 text-xs opacity-75 overflow-x-auto">
{`[
  {
    "title": "Chapter Name",
    "subsections": [
      { "title": "Topic", "content": "Summary..." }
    ]
  }
]`}
                        </pre>
                    </div>
                    
                    <textarea 
                        className="w-full h-48 border border-gray-300 rounded-lg p-3 font-mono text-xs focus:ring-2 focus:ring-academic-500 focus:border-academic-500 outline-none"
                        placeholder="Paste JSON here..."
                        value={importText}
                        onChange={(e) => setImportText(e.target.value)}
                    />
                </div>

                <div className="p-4 border-t bg-gray-50 rounded-b-xl flex justify-between items-center">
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
                        <Button onClick={processImport}>Import Curriculum</Button>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}