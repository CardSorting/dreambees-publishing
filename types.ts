export type EducationStyleId = 'textbook' | 'socratic' | 'case_study' | 'lab_manual' | 'visual_guide';

export interface EducationState {
  metadata: {
    title: string;
    subject: string;
    targetAudience: string;
    difficultyLevel: string;
  };
  chapters: Chapter[];
  selectedStyleId: EducationStyleId;
  images: string[]; // Base64 strings
  activeSectionId: string | null;
  processingState: {
    isGenerating: boolean;
    currentStep: string;
    error: string | null;
  };
}

export interface Chapter {
  id: string;
  title: string;
  subsections: Subsection[];
}

export interface Subsection {
  id: string;
  title: string;
  content_summary: string;
  generatedContent?: EducationSection;
}

// The structure returned by Gemini
export interface EducationSection {
  title: string;
  learning_goal: string;
  content_blocks: EducationContentBlock[];
  activities: EducationActivity[];
  visual_prompt: string;
  figure_caption: string;
  generatedImageUrl?: string;
  layout_notes?: string;
}

export interface EducationContentBlock {
  block_type: 'theory' | 'example' | 'diagram_desc' | 'historical_context' | 'code_snippet' | 'formula' | 'critical_thinking';
  content: string;
}

export interface EducationActivity {
  activity_type: 'quiz' | 'discussion' | 'experiment' | 'coding_challenge' | 'essay_prompt';
  instruction: string;
  solution_key?: string;
}

export interface QueueItem {
  subsectionId: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
}
