import { useMemo, useState, type FormEvent } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { sendChatMessage, type ChatReply } from '../api';
import styles from '../App.module.scss';

export default function AskPanel() {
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
        {chatError && <p className={`${styles.feedback} ${styles.feedbackError}`}>{chatError}</p>}
        {chatReply && (
          <div className={styles.reply}>
            <div className={styles.replyContent} dangerouslySetInnerHTML={{ __html: replyHtml }} />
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
  );
}
