// Educational article type for JSON data (subset of database schema)
export interface EducationArticleData {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  tags?: string[];
  phases?: string[];
  cycleTypes?: string[];
  readingTime?: number;
  featured?: boolean;
  content: string;
}

// Educational content loaded from JSON file
let educationalContent: EducationArticleData[] = [];
let contentLoaded = false;

// Load educational content from JSON file
export async function loadEducationalContent(): Promise<EducationArticleData[]> {
  if (contentLoaded) {
    return educationalContent;
  }

  try {
    const response = await fetch('/data/educational-content.json');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    educationalContent = data.articles || [];
    contentLoaded = true;
    return educationalContent;
  } catch (error) {
    console.error('Failed to load educational content:', error);
    contentLoaded = true;
    return [];
  }
}

// Get all educational articles
export async function getAllArticles(): Promise<EducationArticleData[]> {
  return loadEducationalContent();
}

// Get a specific article by slug
export async function getArticleBySlug(slug: string): Promise<EducationArticleData | undefined> {
  const articles = await loadEducationalContent();
  return articles.find(article => article.slug === slug);
}

// Get featured articles (for home page)
export async function getFeaturedArticles(limit?: number): Promise<EducationArticleData[]> {
  const articles = await loadEducationalContent();
  const featured = articles.filter(article => article.featured);
  return limit ? featured.slice(0, limit) : featured;
}

// Get articles by category
export async function getArticlesByCategory(category: string): Promise<EducationArticleData[]> {
  const articles = await loadEducationalContent();
  return articles.filter(article => article.category === category);
}

// Get relevant articles based on current phase and cycle type
export async function getRelevantArticles(
  phase?: string,
  cycleType?: string,
  limit?: number
): Promise<EducationArticleData[]> {
  const articles = await loadEducationalContent();
  
  let relevant = articles.filter(article => {
    // Match phase if provided
    const phaseMatch = !phase || 
      !article.phases || 
      article.phases.length === 0 ||
      article.phases.includes('all') ||
      article.phases.includes(phase);
    
    // Match cycle type if provided
    const cycleMatch = !cycleType || 
      !article.cycleTypes || 
      article.cycleTypes.length === 0 ||
      article.cycleTypes.includes(cycleType);
    
    return phaseMatch && cycleMatch;
  });

  // Sort by featured first, then by reading time
  relevant.sort((a, b) => {
    if (a.featured && !b.featured) return -1;
    if (!a.featured && b.featured) return 1;
    return (a.readingTime || 0) - (b.readingTime || 0);
  });

  return limit ? relevant.slice(0, limit) : relevant;
}

// Search articles by title, summary, or content
export async function searchArticles(query: string): Promise<EducationArticleData[]> {
  if (!query.trim()) {
    return getAllArticles();
  }

  const articles = await loadEducationalContent();
  const searchTerm = query.toLowerCase();

  return articles.filter(article => {
    const titleMatch = article.title.toLowerCase().includes(searchTerm);
    const summaryMatch = article.summary.toLowerCase().includes(searchTerm);
    const contentMatch = article.content.toLowerCase().includes(searchTerm);
    const tagMatch = article.tags?.some(tag => tag.toLowerCase().includes(searchTerm));
    const categoryMatch = article.category.toLowerCase().includes(searchTerm);

    return titleMatch || summaryMatch || contentMatch || tagMatch || categoryMatch;
  });
}

// Get articles by multiple tags
export async function getArticlesByTags(tags: string[]): Promise<EducationArticleData[]> {
  if (tags.length === 0) {
    return getAllArticles();
  }

  const articles = await loadEducationalContent();
  const lowerTags = tags.map(tag => tag.toLowerCase());

  return articles.filter(article => {
    if (!article.tags || article.tags.length === 0) {
      return false;
    }
    return article.tags.some(tag => 
      lowerTags.includes(tag.toLowerCase())
    );
  });
}

// Get unique categories
export async function getCategories(): Promise<string[]> {
  const articles = await loadEducationalContent();
  const categories = new Set(articles.map(article => article.category));
  return Array.from(categories);
}

// Get unique tags
export async function getAllTags(): Promise<string[]> {
  const articles = await loadEducationalContent();
  const tags = new Set<string>();
  articles.forEach(article => {
    article.tags?.forEach(tag => tags.add(tag));
  });
  return Array.from(tags);
}

// Format category for display
export function formatCategory(category: string): string {
  return category
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Get reading time estimate in human-readable format
export function formatReadingTime(minutes: number | null | undefined): string {
  if (!minutes) return 'Quick read';
  if (minutes < 5) return `${minutes} min read`;
  return `${minutes} min read`;
}

// Get category icon
export function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    'medications': '💊',
    'procedures': '🏥',
    'emotional-support': '💜',
    'nutrition': '🥗',
    'side-effects': '⚠️',
  };
  return icons[category] || '📖';
}
