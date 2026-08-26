import { apiRequest } from '../../shared/api';

export interface ArticleCategory {
  id: string;
  name: string;
  code: string;
}

export interface AuthorRef {
  id: string;
  full_name: string;
}

export interface Article {
  id: string;
  title: string;
  body: string;
  category: ArticleCategory;
  tags: string[];
  author: AuthorRef;
  created_at: string;
  updated_at: string;
}

export interface ArticleCreatePayload {
  title: string;
  body: string;
  category_id: string;
  tags: string[];
}

export interface ArticleUpdatePayload {
  title?: string;
  body?: string;
  category_id?: string;
  tags?: string[];
}

export interface ArticleListFilters {
  q?: string;
  category_id?: string;
}

function buildQuery(filters: ArticleListFilters = {}): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function listArticleCategories(token: string): Promise<{ items: ArticleCategory[] }> {
  return apiRequest<{ items: ArticleCategory[] }>('/api/kb/categories', { method: 'GET' }, token);
}

export function createArticleCategory(token: string, name: string, code: string): Promise<ArticleCategory> {
  return apiRequest<ArticleCategory>('/api/kb/categories', {
    method: 'POST',
    body: JSON.stringify({ name, code }),
  }, token);
}

export function createArticle(token: string, payload: ArticleCreatePayload): Promise<Article> {
  return apiRequest<Article>('/api/kb/articles', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export function listArticles(token: string, filters?: ArticleListFilters): Promise<{ items: Article[] }> {
  return apiRequest<{ items: Article[] }>(`/api/kb/articles${buildQuery(filters)}`, { method: 'GET' }, token);
}

export function getArticle(token: string, id: string): Promise<Article> {
  return apiRequest<Article>(`/api/kb/articles/${id}`, { method: 'GET' }, token);
}

export function updateArticle(token: string, id: string, payload: ArticleUpdatePayload): Promise<Article> {
  return apiRequest<Article>(`/api/kb/articles/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }, token);
}
