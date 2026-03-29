import { FormEvent, useState } from "react";
import axios from "axios";
import styles from "./App.module.css";

type Source = {
  id: string;
  title: string;
  snippet: string;
};

type ChatResponse = {
  answer: string;
  sources: Source[];
};

const API_URL = "http://localhost:4000/chat";

export function App() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setError("");

    try {
      const response = await axios.post<ChatResponse>(API_URL, { question });
      setAnswer(response.data.answer);
      setSources(response.data.sources);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.error ?? err.message
        : err instanceof Error
          ? err.message
          : "Unknown error";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.main}>
      <section className={styles.card}>
        <h1 className={styles.title}>Product Learning Assistant</h1>
        <p className={styles.text}>
          Задай вопрос по платформе. Сейчас используется локальный RAG-lite:
          поиск по документации без LLM.
        </p>

        <form onSubmit={onSubmit} className={styles.form}>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Например: как быстрее собрать кампанию с минимальным набором сущностей?"
            rows={4}
            className={styles.textarea}
          />
          <button type="submit" disabled={loading} className={styles.button}>
            {loading ? "Думаю..." : "Спросить"}
          </button>
        </form>

        {error ? <p className={styles.error}>Ошибка: {error}</p> : null}

        {answer ? (
          <article className={styles.answerBox}>
            <h2 className={styles.subtitle}>Ответ</h2>
            <p className={styles.text}>{answer}</p>
            <h3 className={styles.subtitle}>Источники</h3>
            {sources.map((source) => (
              <div key={source.id} className={styles.source}>
                <strong>{source.title}</strong>
                <p className={styles.sourceSnippet}>{source.snippet}</p>
              </div>
            ))}
          </article>
        ) : null}
      </section>
    </main>
  );
}
