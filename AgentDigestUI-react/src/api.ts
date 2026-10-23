const API_URL = 'http://localhost:3000';

export interface Source {
  id: number;
  title: string | null;
  url: string | null;
  content: string | null;
  createdAt: string;
}

export interface Citation {
  sourceId: number;
  title: string | null;
  url: string | null;
}

export interface ChatReply {
  reply: string;
  citations: Citation[];
}

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function parseErrorMessage(res: Response): Promise<string | null> {
  try {
    const body = await res.json();
    return typeof body?.message === 'string' ? body.message : null;
  } catch {
    return null;
  }
}

export async function fetchSources(): Promise<Source[]> {
  const res = await fetch(`${API_URL}/sources`);
  if (!res.ok) throw new ApiError('Failed to load sources');
  return res.json();
}

export async function createSource(input: {
  title?: string;
  url?: string;
  content?: string;
}): Promise<Source> {
  const res = await fetch(`${API_URL}/sources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new ApiError((await parseErrorMessage(res)) ?? 'Failed to create source');
  }
  return res.json();
}

export async function deleteSource(id: number): Promise<void> {
  const res = await fetch(`${API_URL}/sources/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new ApiError('Failed to delete source');
}

export async function sendChatMessage(message: string): Promise<ChatReply> {
  const res = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) throw new ApiError('Failed to get chat reply');
  return res.json();
}
