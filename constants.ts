import { EducationStyleId } from './types';

export const GEMINI_MODEL_TEXT = 'gemini-3-flash-preview'; 
export const GEMINI_MODEL_IMAGE = 'gemini-3-pro-image-preview'; 

export const EDUCATION_STYLES: Record<EducationStyleId, {
  name: string;
  description: string;
  color: string;
  systemInstruction: string;
}> = {
  textbook: {
    name: 'Textbook',
    description: 'Formal, structured, definition-focused content suitable for academic reference.',
    color: 'bg-blue-100 border-blue-200',
    systemInstruction: 'You are an academic textbook author. Write clearly, define terms rigorously, and provide structured theoretical explanations.'
  },
  socratic: {
    name: 'Socratic Dialogue',
    description: 'Question-based conversational style that guides learners to conclusions.',
    color: 'bg-emerald-100 border-emerald-200',
    systemInstruction: 'You are a Socratic tutor. Teach by asking guiding questions. Frame content as a dialogue or a series of inquiries that lead to the learning goal.'
  },
  case_study: {
    name: 'Case Study',
    description: 'Real-world scenarios and analytical problem solving.',
    color: 'bg-amber-100 border-amber-200',
    systemInstruction: 'You are a business case analyst. Present content through real-world scenarios, problems, and outcomes. Focus on application and analysis.'
  },
  lab_manual: {
    name: 'Lab Manual',
    description: 'Hands-on, step-by-step instructions and experimental procedures.',
    color: 'bg-slate-100 border-slate-200',
    systemInstruction: 'You are a laboratory instructor. Focus on procedures, safety, observation, and step-by-step execution. Use imperative language.'
  },
  visual_guide: {
    name: 'Visual Guide',
    description: 'Image-heavy descriptions with minimal text, focusing on spatial understanding.',
    color: 'bg-purple-100 border-purple-200',
    systemInstruction: 'You are a visual designer. Focus on describing spatial relationships, colors, and forms. Keep text concise and descriptive of visual elements.'
  }
};

export const PAGE_CONSTRAINTS_PROMPT = `
STRICT OUTPUT CONSTRAINTS FOR SINGLE PAGE A4:
- The content MUST fit on a single A4 page.
- Maximum ~1500 words total.
- Maximum 4 content blocks.
- Generate EXACTLY 1 visual_prompt for a diagram.
- Generate EXACTLY 1 figure_caption.
`;