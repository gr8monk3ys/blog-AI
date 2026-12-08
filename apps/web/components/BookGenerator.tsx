import { useEffect, useRef, useState } from 'react';
import { Switch } from '@headlessui/react';
import { BookOpenIcon, LightBulbIcon, PencilIcon, AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline';
import { BookGenerationOptions } from '../types/book';
import { BookGenerationResponse, ContentGenerationResponse } from '../types/content';
import { API_ENDPOINTS, getDefaultHeaders, checkServerConnection } from '../lib/api';
import BrandVoiceSelector from './brand/BrandVoiceSelector'
import type { BrandProfile } from '../types/brand'
import type { LlmProviderType } from '../types/llm'
import { useLlmConfig } from '../hooks/useLlmConfig'

interface BookGeneratorProps {
  conversationId: string;
  setContent: (content: ContentGenerationResponse) => void;
  setLoading: (loading: boolean) => void;
}

function useBookGeneratorView({ conversationId, setContent, setLoading }: BookGeneratorProps) {
  const [title, setTitle] = useState('');
  const [numChapters, setNumChapters] = useState(5);
  const [sectionsPerChapter, setSectionsPerChapter] = useState(3);
  const [keywords, setKeywords] = useState('');
  const [tone, setTone] = useState<BookGenerationOptions['tone']>('informative');
  const [useResearch, setUseResearch] = useState(false);
  const [proofread, setProofread] = useState(true);
  const [humanize, setHumanize] = useState(true);
  const [brandVoiceEnabled, setBrandVoiceEnabled] = useState(false)
  const [selectedBrandProfile, setSelectedBrandProfile] = useState<BrandProfile | null>(null)
  const { availableProviders, defaultProvider } = useLlmConfig()
  const [providerType, setProviderType] = useState<LlmProviderType>(defaultProvider)
  const [error, setError] = useState<string | null>(null);

  const hasUserSelection = useRef(false)

  useEffect(() => {
    if (!hasUserSelection.current && defaultProvider) {
      setProviderType(defaultProvider)
    }
  }, [defaultProvider])

  // Mock book data for development or when server is not available
  const generateMockBook = (): BookGenerationResponse => {
    const bookTitle = title || "The Future of Artificial Intelligence";
    const chapters = [];
    
    // Generate mock chapters
    for (let i = 1; i <= numChapters; i++) {
      const topics = [];
      
      // Generate topics for each chapter
      for (let j = 1; j <= sectionsPerChapter; j++) {
        topics.push({
          title: `Topic ${j}`,
          content: `This is sample content for Topic ${j} in Chapter ${i}. In a real book, this would contain several paragraphs of informative text about this specific topic. The content would be well-researched, engaging, and tailored to the book's overall theme and tone.

This paragraph provides additional details and examples to illustrate the main points of this topic. It might include statistics, case studies, or anecdotes that help the reader understand the concepts being presented.

Finally, this paragraph would wrap up the topic and potentially transition to the next section, ensuring a smooth flow throughout the chapter. The writing style would match the selected tone and incorporate relevant keywords naturally.`
        });
      }
      
      chapters.push({
        number: i,
        title: `Chapter ${i}: ${["Introduction to", "Understanding", "Exploring", "Advanced Concepts in", "The Future of"][i % 5]} ${["Artificial Intelligence", "Machine Learning", "Neural Networks", "Deep Learning", "Natural Language Processing"][i % 5]}`,
        topics
      });
    }
    
    return {
      success: true,
      type: "book",
      content: {
        title: bookTitle,
        description: `A comprehensive exploration of artificial intelligence, its current applications, and future potential in ${new Date().getFullYear()}.`,
        date: new Date().toISOString(),
        image: "https://example.com/ai-book-cover.jpg",
        tags: keywords.split(',').map(k => k.trim()).filter(k => k) || ["AI", "Technology", "Future"],
        chapters
      }
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (brandVoiceEnabled && !selectedBrandProfile) {
        setError('Select a brand profile (or disable Brand Voice) to continue.')
        setLoading(false)
        return
      }

      // Check if server is running
      const isServerConnected = await checkServerConnection();
      
      if (!isServerConnected) {
        // In production, never fall back to mock output.
        if (process.env.NODE_ENV === 'production') {
          throw new Error('Backend unavailable. Please try again later.');
        }

        // Use mock data in development if server is not running
        setTimeout(() => {
          setContent(generateMockBook());
          setLoading(false);
        }, 5000); // Simulate longer generation delay for books
        return;
      }
      
      // Server is running, make the real request
      const response = await fetch(API_ENDPOINTS.generateBook, {
        method: 'POST',
        headers: await getDefaultHeaders(),
        body: JSON.stringify({
          title,
          num_chapters: numChapters,
          sections_per_chapter: sectionsPerChapter,
          keywords: keywords.split(',').map(k => k.trim()).filter(k => k),
          tone,
          research: useResearch,
          provider_type: providerType,
          proofread,
          humanize,
          conversation_id: conversationId,
          ...(brandVoiceEnabled && selectedBrandProfile?.id
            ? { brand_profile_id: selectedBrandProfile.id }
            : {}),
        }),
      });

      if (!response.ok) {
        const errorData = (await response.json().catch(() => ({}))) as Record<string, unknown>;
        const detail = errorData?.detail
        const message =
          typeof detail === 'string'
            ? detail
            : detail && typeof detail === 'object' && typeof (detail as Record<string, unknown>).error === 'string'
            ? (detail as Record<string, unknown>).error as string
            : typeof errorData?.error === 'string'
            ? errorData.error as string
            : `Server error: ${response.status}`
        const err = new Error(message) as Error & { status?: number }
        err.status = response.status
        throw err
      }

      const data = (await response.json()) as ContentGenerationResponse;
      if (!data.success) {
        throw new Error(data.detail || 'Failed to generate book');
      }
      setContent(data);
    } catch (err) {
      console.error('Error generating book:', err);
      const status = (err as Error & { status?: number })?.status
      if (status === 401 || status === 403) {
        setError('Sign in to generate books.')
      } else if (status === 429) {
        setError('Usage limit reached. Upgrade your plan to continue generating books.')
      } else {
        setError(err instanceof Error ? err.message : 'Failed to generate book. Please try again.')
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="flex items-center mb-6">
        <BookOpenIcon aria-hidden="true" className="h-5 w-5 text-amber-700 mr-2" />
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Book Generator</h2>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-4 border border-amber-100 dark:border-amber-800">
          <div className="flex items-center mb-2">
            <PencilIcon aria-hidden="true" className="h-4 w-4 text-amber-700 mr-2" />
            <label htmlFor="title" className="block text-sm font-medium text-amber-800 dark:text-amber-400">
              Book Title
            </label>
          </div>
          <input
            name="title"
            autoComplete="off"
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 shadow-xs focus-visible:border-amber-500 focus-visible:ring-amber-500 bg-white dark:bg-gray-800 dark:text-gray-100"
            placeholder="Enter book title…"
            required
          />
        </div>

        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-800">
          <div className="flex items-center mb-3">
            <AdjustmentsHorizontalIcon aria-hidden="true" className="h-4 w-4 text-amber-700 mr-2" />
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">Book Structure</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="numChapters" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Number of Chapters
              </label>
              <input
                name="numChapters"
                autoComplete="off"
                inputMode="decimal"
                type="number"
                id="numChapters"
                value={numChapters}
                onChange={(e) => setNumChapters(parseInt(e.target.value, 10))}
                min={1}
                max={20}
                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 shadow-xs focus-visible:border-amber-500 focus-visible:ring-amber-500"
              />
            </div>
            <div>
              <label htmlFor="sectionsPerChapter" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Topics per Chapter
              </label>
              <input
                name="sectionsPerChapter"
                autoComplete="off"
                inputMode="decimal"
                type="number"
                id="sectionsPerChapter"
                value={sectionsPerChapter}
                onChange={(e) => setSectionsPerChapter(parseInt(e.target.value, 10))}
                min={1}
                max={10}
                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 shadow-xs focus-visible:border-amber-500 focus-visible:ring-amber-500"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="keywords" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Keywords (comma separated)
            </label>
            <input
              name="keywords"
              autoComplete="off"
              type="text"
              id="keywords"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 shadow-xs focus-visible:border-amber-500 focus-visible:ring-amber-500"
              placeholder="AI, technology, future…"
            />
          </div>

          <div>
            <label htmlFor="tone" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Tone
            </label>
            <select
              name="tone"
              id="tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as BookGenerationOptions['tone'])}
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 shadow-xs focus-visible:border-amber-500 focus-visible:ring-amber-500"
            >
              <option value="informative">Informative</option>
              <option value="conversational">Conversational</option>
              <option value="professional">Professional</option>
              <option value="friendly">Friendly</option>
              <option value="authoritative">Authoritative</option>
              <option value="technical">Technical</option>
            </select>
          </div>

          <div>
            <label htmlFor="provider" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Model Provider
            </label>
            <select
              name="provider"
              id="provider"
              value={providerType}
              onChange={(e) => {
                hasUserSelection.current = true
                setProviderType(e.target.value as LlmProviderType)
              }}
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 shadow-xs focus-visible:border-amber-500 focus-visible:ring-amber-500"
              disabled={(availableProviders || []).length <= 1}
            >
              {(availableProviders || []).map((p) => (
                <option key={p} value={p}>
                  {p === 'openai' ? 'OpenAI' : p === 'anthropic' ? 'Anthropic' : 'Gemini'}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-800">
          <div className="flex items-center mb-3">
            <LightBulbIcon aria-hidden="true" className="h-4 w-4 text-amber-700 mr-2" />
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">Advanced Options</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-3">
              <Switch
                checked={useResearch}
                onChange={setUseResearch}
                aria-label="Use web research"
                className={`${
                  useResearch ? 'bg-amber-600' : 'bg-gray-200'
                } relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2`}
              >
                <span
                  className={`${
                    useResearch ? 'translate-x-6' : 'translate-x-1'
                  } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                />
              </Switch>
              <span className="text-sm text-gray-700 dark:text-gray-300">Use web research</span>
            </div>

            <div className="flex items-center space-x-3">
              <Switch
                checked={proofread}
                onChange={setProofread}
                aria-label="Proofread content"
                className={`${
                  proofread ? 'bg-amber-600' : 'bg-gray-200'
                } relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2`}
              >
                <span
                  className={`${
                    proofread ? 'translate-x-6' : 'translate-x-1'
                  } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                />
              </Switch>
              <span className="text-sm text-gray-700 dark:text-gray-300">Proofread content</span>
            </div>

            <div className="flex items-center space-x-3">
              <Switch
                checked={humanize}
                onChange={setHumanize}
                aria-label="Humanize content"
                className={`${
                  humanize ? 'bg-amber-600' : 'bg-gray-200'
                } relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2`}
              >
                <span
                  className={`${
                    humanize ? 'translate-x-6' : 'translate-x-1'
                  } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                />
              </Switch>
              <span className="text-sm text-gray-700 dark:text-gray-300">Humanize content</span>
            </div>
          </div>

          <div className="mt-4">
            <BrandVoiceSelector
              enabled={brandVoiceEnabled}
              onEnabledChange={setBrandVoiceEnabled}
              selectedProfile={selectedBrandProfile}
              onProfileChange={setSelectedBrandProfile}
            />
          </div>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg text-sm" role="alert">
            <p className="font-medium">Error</p>
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              className="mt-2 text-xs bg-red-100 hover:bg-red-200 px-2 py-1 rounded-sm transition-colors"
            >
              Dismiss
            </button>
          </div>
        )}

        <button
          type="submit"
          className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-xs text-sm font-medium text-white bg-linear-to-r from-amber-700 to-amber-800 hover:from-amber-800 hover:to-amber-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber-500 transition"
        >
          Generate Book
        </button>
      </form>
    </div>
  );
}

export default function BookGenerator(props: BookGeneratorProps) {
  return useBookGeneratorView(props)
}
