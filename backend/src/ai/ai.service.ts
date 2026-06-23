import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

interface GeneratedPost {
  title: string;
  content: string;
  tags: string[];
}

export interface TrendingTopic {
  title: string;
  description: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly genAI: GoogleGenAI | null = null;
  private readonly model: string;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (apiKey) {
      this.genAI = new GoogleGenAI({ apiKey });
    } else {
      this.logger.warn('GEMINI_API_KEY not set. AI generation will be unavailable.');
    }
    this.model = this.config.get<string>('GEMINI_MODEL') || 'gemini-2.0-flash';
  }

  async generateTechTalkPost(
    prompt: string,
    size?: 'short' | 'medium' | 'long',
    tone?: 'professional' | 'casual' | 'technical',
    instructions?: string,
  ): Promise<GeneratedPost> {
    if (!this.genAI) {
      throw new Error('Gemini API key not configured. Set GEMINI_API_KEY in your .env file.');
    }

    const sizeGuide: Record<string, string> = {
      short: 'Write a concise post (2-3 short paragraphs).',
      medium: 'Write a standard post (4-6 paragraphs with 2-3 sections).',
      long: 'Write an in-depth post (8+ paragraphs with 4+ sections, tables, code examples).',
    };

    const toneGuide: Record<string, string> = {
      professional: 'Use a professional, polished tone suitable for a corporate engineering blog.',
      casual: 'Use a casual, conversational tone as if talking to fellow developers over coffee.',
      technical: 'Use a deeply technical tone with precise terminology, benchmarks, and code-level details.',
    };

    const systemPrompt = `You are a technical content writer. Generate a well-structured tech blog post in HTML format based on the user's request.

Rules:
- Return ONLY valid JSON with keys: title (string), content (string of HTML), tags (string array)
- Content must be clean HTML that can be rendered in a div (no <html>/<body> tags)
- Use <h2>, <h3> for headings
- Use <p> for paragraphs
- Use <ul>/<ol> for lists
- Use <table> with <thead>/<tbody> for comparisons or data
- Use <pre><code> for code snippets with language hint (e.g. <code class="language-javascript">)
- Use <pre><code class="language-mermaid"> for diagrams (flowcharts, architecture, sequences, etc.)
- Use <blockquote> for quotes or highlights
- Use <strong> and <em> for emphasis
- Make the content informative and production-quality
- Include a brief introduction and conclusion
- Tags should be 3-5 relevant technology tags

${size ? `\nPost length: ${sizeGuide[size]}` : ''}
${tone ? `\nTone: ${toneGuide[tone]}` : ''}
${instructions ? `\nAdditional instructions from the user: ${instructions}` : ''}`;

    try {
      const response = await this.genAI.models.generateContent({
        model: this.model,
        contents: [
          { role: 'user', parts: [{ text: `${systemPrompt}\n\nUser request: ${prompt}` }] },
        ],
      });

      const text = response.text?.trim() || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('AI response did not contain valid JSON');
      }

      const parsed = JSON.parse(jsonMatch[0]) as GeneratedPost;
      if (!parsed.title || !parsed.content) {
        throw new Error('AI response missing required fields');
      }

      return {
        title: parsed.title,
        content: parsed.content,
        tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 10) : [],
      };
    } catch (err) {
      this.logger.error('Gemini generation failed', err);
      throw err;
    }
  }

  async generateTrendingTopics(page: number = 1): Promise<TrendingTopic[]> {
    if (!this.genAI) {
      throw new Error('Gemini API key not configured. Set GEMINI_API_KEY in your .env file.');
    }

    const today = new Date().toISOString().split('T')[0];
    const recentEvents = new Date();
    const monthYear = recentEvents.toLocaleString('en-US', { month: 'long', year: 'numeric' });

    const systemPrompt = `You are a tech trend analyst. Generate 10 popular and trending technologies, frameworks, libraries, and tools for ${monthYear} (today: ${today}).

Rules:
- Return ONLY valid JSON with key: topics (array of {title: string, description: string})
- Each topic MUST be a SPECIFIC technology, framework, library, or tool (e.g. "React 19", "Next.js 15", "NestJS", "TypeScript 5.x", "Bun", "Tailwind CSS v4", "Prisma ORM", "tRPC", "MongoDB 8", "GraphQL", "Docker", "Kubernetes", "Rust", "Python 3.13", "Vite", "Svelte 5", "Astro", "Biome", "Playwright")
- NOT general trends or concepts — be concrete and specific
- Cover diverse ecosystems: frontend, backend, databases, DevOps, testing, languages, mobile, AI/ML tools
- Each description should be 1-2 sentences explaining what it is and why it's relevant now
- Page ${page} — if page > 1, generate DIFFERENT technologies from previous pages
- Do NOT repeat topics across pages`;

    try {
      const response = await this.genAI.models.generateContent({
        model: this.model,
        contents: [
          { role: 'user', parts: [{ text: systemPrompt }] },
        ],
      });

      const text = response.text?.trim() || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('AI response did not contain valid JSON');
      }

      const parsed = JSON.parse(jsonMatch[0]) as { topics: TrendingTopic[] };
      if (!Array.isArray(parsed.topics)) {
        throw new Error('AI response missing topics array');
      }

      return parsed.topics.slice(0, 10);
    } catch (err) {
      this.logger.error('Gemini trending topics generation failed', err);
      throw err;
    }
  }

  async answerPostQuestion(postTitle: string, postContent: string, question: string): Promise<string> {
    if (!this.genAI) {
      throw new Error('Gemini API key not configured.');
    }

    const plainContent = postContent.replace(/<[^>]*>/g, '').slice(0, 8000);

    const prompt = `You are a technical Q&A assistant. Answer the user's question based on the blog post below.

Post Title: ${postTitle}
Post Content: ${plainContent}

Question: ${question}

Answer concisely and accurately. If the post doesn't contain enough information, supplement with your general knowledge.`;

    try {
      const response = await this.genAI.models.generateContent({
        model: this.model,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      });
      return response.text?.trim() || 'I was unable to generate an answer.';
    } catch (err) {
      this.logger.error('AI question answering failed', err);
      throw err;
    }
  }

  async suggestQuestions(postTitle: string, postContent: string): Promise<string[]> {
    if (!this.genAI) {
      throw new Error('Gemini API key not configured.');
    }

    const plainContent = postContent.replace(/<[^>]*>/g, '').slice(0, 5000);

    const prompt = `Based on this blog post, suggest 4 insightful questions that readers might want to ask.

Post Title: ${postTitle}
Post Content: ${plainContent}

Return ONLY valid JSON: { "questions": ["question 1", "question 2", "question 3", "question 4"] }

Questions should be specific to the post's topic, not generic.`;

    try {
      const response = await this.genAI.models.generateContent({
        model: this.model,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      });

      const text = response.text?.trim() || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('AI response did not contain valid JSON');

      const parsed = JSON.parse(jsonMatch[0]) as { questions: string[] };
      return Array.isArray(parsed.questions) ? parsed.questions.slice(0, 4) : [];
    } catch (err) {
      this.logger.error('AI suggested questions generation failed', err);
      return [];
    }
  }
}
