import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import {
  ApiError,
  createSource,
  deleteSource,
  fetchSources,
  sendChatMessage,
  type ChatReply,
  type Source,
} from './api';
import styles from './App.module.scss';

type AddMode = 'url' | 'text';

export default function App() {
  const [sources, setSources] = useState<Source[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState(true);

  const [addMode, setAddModeState] = useState<AddMode>('url');
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newContent, setNewContent] = useState('');
  const [creating, setCreating] = useState(false);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [sourceNotice, setSourceNotice] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [chatMessage, setChatMessage] = useState('');
  const [chatReply, setChatReply] = useState<ChatReply | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  // marked's output can carry HTML from scraped source content relayed through
  // the LLM reply, and dangerouslySetInnerHTML — unlike Angular's [innerHTML] —
  // does not sanitize automatically, so we run it through DOMPurify ourselves.
  const replyHtml = useMemo(() => {
    if (!chatReply) return '';
    return DOMPurify.sanitize(marked.parse(chatReply.reply) as string);
  }, [chatReply]);

  function loadSources(): void {
    setSourcesLoading(true);
    fetchSources()
      .then((data) => setSources(data))
      .catch(() => {})
      .finally(() => setSourcesLoading(false));
  }

  useEffect(() => {
    loadSources();
  }, []);

  function setAddMode(mode: AddMode): void {
    setAddModeState(mode);
    setSourceError(null);
  }

  function handleCreateSource(e: FormEvent): void {
    e.preventDefault();

    const url = newUrl.trim();
    const content = newContent.trim();

    if (addMode === 'url' && !url) {
      setSourceError('Enter a webpage or YouTube URL.');
      return;
    }
    if (addMode === 'text' && !content) {
      setSourceError('Paste some content first.');
      return;
    }

    setSourceError(null);
    setSourceNotice(null);
    setCreating(true);
    createSource({
      title: newTitle.trim() || undefined,
      url: addMode === 'url' ? url : undefined,
      content: addMode === 'text' ? content : undefined,
    })
      .then((source) => {
        setNewTitle('');
        setNewUrl('');
        setNewContent('');
        setSourceNotice(`Added "${source.title || 'Untitled'}".`);
        loadSources();
      })
      .catch((err: unknown) => {
        const serverMessage = err instanceof ApiError ? err.message : null;
        setSourceError(
          serverMessage ??
            (addMode === 'url'
              ? "Couldn't fetch that URL or video. Check it's reachable and try again."
              : "Couldn't add that source. Try again."),
        );
      })
      .finally(() => setCreating(false));
  }

  function handleDeleteSource(id: number): void {
    setDeletingId(id);
    deleteSource(id)
      .then(() => loadSources())
      .catch(() => {})
      .finally(() => setDeletingId(null));
  }

  function handleSendChat(e: FormEvent): void {
    e.preventDefault();

    const message = chatMessage.trim();
    if (!message) return;

    setAsking(true);
    setChatReply(null);
    setChatError(null);
    sendChatMessage(message)
      .then((reply) => setChatReply(reply))
      .catch(() => setChatError("Couldn't get an answer. Try again in a moment."))
      .finally(() => setAsking(false));
  }

  return (
    <div className={styles.appShell}>
      <div className={styles.content}>
        <header className={styles.appHeader}>
          <h1>AgentDigest</h1>
          <p className={styles.tagline}>
            Your personal library — ask it questions and get cited answers.
          </p>
        </header>

        <main className={styles.layout}>
          <section className={styles.panel} aria-labelledby="sources-heading">
            <h2 id="sources-heading">Sources</h2>

            <form className={styles.stack} onSubmit={handleCreateSource}>
              <fieldset className={styles.modeToggle}>
                <legend className={styles.srOnly}>How do you want to add this source?</legend>

                <input
                  type="radio"
                  id="mode-url"
                  name="addMode"
                  className={styles.srOnlyInput}
                  checked={addMode === 'url'}
                  onChange={() => setAddMode('url')}
                />
                <label htmlFor="mode-url" className={styles.modePill}>
                  From a URL
                </label>

                <input
                  type="radio"
                  id="mode-text"
                  name="addMode"
                  className={styles.srOnlyInput}
                  checked={addMode === 'text'}
                  onChange={() => setAddMode('text')}
                />
                <label htmlFor="mode-text" className={styles.modePill}>
                  Paste text
                </label>
              </fieldset>

              <div className={styles.field}>
                <label htmlFor="source-title">
                  Title <span className={styles.optional}>(optional)</span>
                </label>
                <input
                  type="text"
                  id="source-title"
                  name="title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>

              {addMode === 'url' ? (
                <div className={styles.field}>
                  <label htmlFor="source-url">Article or YouTube URL</label>
                  <input
                    type="url"
                    id="source-url"
                    name="url"
                    placeholder="https://example.com/article or https://youtube.com/watch?v=..."
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                  />
                  <p className={styles.hint}>
                    Paste a webpage link and we'll extract its article text, or a YouTube video link
                    and we'll pull its transcript — automatically.
                  </p>
                </div>
              ) : (
                <div className={styles.field}>
                  <label htmlFor="source-content">Content</label>
                  <textarea
                    id="source-content"
                    name="content"
                    rows={5}
                    placeholder="Paste the article text here..."
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                  />
                </div>
              )}

              <div className={styles.formFeedback} aria-live="polite">
                {sourceError && (
                  <p className={`${styles.feedback} ${styles.feedbackError}`}>{sourceError}</p>
                )}
                {sourceNotice && (
                  <p className={`${styles.feedback} ${styles.feedbackSuccess}`}>{sourceNotice}</p>
                )}
              </div>

              <button type="submit" className={styles.btnPrimary} disabled={creating}>
                {creating ? (
                  <>
                    <span className={styles.spinner} aria-hidden="true" /> Adding…
                  </>
                ) : (
                  'Add Source'
                )}
              </button>
            </form>

            <ul className={styles.sourceList} aria-label="Your sources">
              {sourcesLoading ? (
                <>
                  <li className={`${styles.sourceItem} ${styles.skeleton}`} aria-hidden="true" />
                  <li className={`${styles.sourceItem} ${styles.skeleton}`} aria-hidden="true" />
                </>
              ) : sources.length === 0 ? (
                <li className={styles.emptyState}>
                  No sources yet — add an article above to get started.
                </li>
              ) : (
                sources.map((source) => (
                  <li key={source.id} className={styles.sourceItem}>
                    <div className={styles.sourceInfo}>
                      <span className={styles.sourceTitle}>{source.title || 'Untitled'}</span>
                      {source.url && (
                        <a
                          className={styles.sourceUrl}
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {source.url}
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      className={styles.btnIcon}
                      aria-label={`Delete ${source.title || 'Untitled'}`}
                      disabled={deletingId === source.id}
                      onClick={() => handleDeleteSource(source.id)}
                    >
                      {deletingId === source.id ? (
                        <span className={styles.spinner} aria-hidden="true" />
                      ) : (
                        <span aria-hidden="true">✕</span>
                      )}
                    </button>
                  </li>
                ))
              )}
            </ul>
          </section>

          <section className={`${styles.panel} ${styles.panelAsk}`} aria-labelledby="ask-heading">
            <h2 id="ask-heading">Ask a question</h2>
            <p className={styles.panelSubtitle}>
              Answers are grounded in your saved sources, with citations.
            </p>

            <form className={`${styles.stack} ${styles.chatForm}`} onSubmit={handleSendChat}>
              <div className={styles.field}>
                <label htmlFor="chat-message" className={styles.srOnly}>
                  Your question
                </label>
                <input
                  type="text"
                  id="chat-message"
                  name="message"
                  placeholder="Ask something about your sources..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                />
              </div>
              <button type="submit" className={styles.btnPrimary} disabled={asking}>
                {asking ? (
                  <>
                    <span className={styles.spinner} aria-hidden="true" /> Thinking…
                  </>
                ) : (
                  'Ask'
                )}
              </button>
            </form>

            <div className={styles.chatResult} aria-live="polite">
              {chatError && (
                <p className={`${styles.feedback} ${styles.feedbackError}`}>{chatError}</p>
              )}
              {chatReply && (
                <div className={styles.reply}>
                  <div
                    className={styles.replyContent}
                    dangerouslySetInnerHTML={{ __html: replyHtml }}
                  />
                  {chatReply.citations.length > 0 && (
                    <div className={styles.citations}>
                      <span className={styles.citationsLabel}>Sources:</span>
                      {chatReply.citations.map((citation) => (
                        <span key={citation.sourceId} className={styles.citation}>
                          {citation.title || 'Untitled'}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
