
import { useEffect, useState } from "react";
import { api, errorText } from "../api.js";

export default function Quiz() {
  const [topics, setTopics] = useState([]);
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadingTopics, setLoadingTopics] = useState(true);

  useEffect(() => {
    api.get("/docs")
      .then((r) => {
        const t = [...new Set(r.data.docs.map((d) => d.topic))];
        setTopics(t);
        if (t[0]) setTopic(t[0]);
      })
      .catch((err) => setError(errorText(err)))
      .finally(() => setLoadingTopics(false));
  }, []);

  const start = async () => {
    if (!topic) return;

    setLoading(true);
    setError("");

    try {
      const { data } = await api.post("/study/quiz", {
        topic,
        count: 5,
      });

      if (!data.questions?.length) {
        setError("No questions were generated. Try again.");
        return;
      }

      setQuestions(data.questions);
      setIndex(0);
      setPicked(null);
      setScore(0);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  const choose = (i) => {
    if (picked !== null) return;

    setPicked(i);

    const correct = i === questions[index].answerIndex;

    if (correct) setScore((s) => s + 1);

    api.post("/study/mastery", { topic, correct })
      .catch((err) => setError(errorText(err)));
  };

  const next = () => {
    setIndex((i) => i + 1);
    setPicked(null);
  };

  const restart = () => {
    setQuestions(null);
    setIndex(0);
    setPicked(null);
    setScore(0);
    setError("");
  };

  const q = questions?.[index];
  const finished = questions && index >= questions.length;
  const progress = questions
    ? ((index + (picked !== null ? 1 : 0)) / questions.length) * 100
    : 0;

  return (
    <div className="min-h-screen bg-[#f5f7fc] px-4 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-4xl">

        {/* Header */}
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Test your knowledge
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            AI Quiz
          </h1>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Practice what you've learned with questions generated from your
            own study materials.
          </p>
        </div>

        {/* Topic Selection */}
        {!questions && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-2xl">
                ✨
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  Create your quiz
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose a topic from your uploaded notes.
                </p>
              </div>
            </div>

            {loadingTopics ? (
              <p className="text-sm text-slate-500">Loading your topics...</p>
            ) : topics.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <div className="text-4xl">📚</div>
                <h3 className="mt-3 font-semibold text-slate-800">
                  No study materials found
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Upload a PDF, TXT or Markdown file in your Library first.
                </p>
              </div>
            ) : (
              <>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Select topic
                </label>

                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  {topics.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>

                <div className="mt-5 rounded-xl bg-indigo-50 p-4">
                  <p className="text-sm font-semibold text-indigo-900">
                    Your quiz includes
                  </p>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm text-indigo-800">
                    <span>✓ 5 questions</span>
                    <span>✓ Multiple choice</span>
                    <span>✓ AI-generated</span>
                  </div>
                </div>

                <button
                  onClick={start}
                  disabled={loading || !topic}
                  className="mt-6 w-full rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Generating your quiz..." : "Start Quiz →"}
                </button>
              </>
            )}

            {error && (
              <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </p>
            )}
          </div>
        )}

        {/* Active Quiz */}
        {q && !finished && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                {topic}
              </span>
              <span className="text-sm font-semibold text-slate-500">
                Question {index + 1} of {questions.length}
              </span>
            </div>

            {/* Progress */}
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Question {index + 1}
              </p>
              <h2 className="mt-3 text-xl font-semibold leading-relaxed text-slate-900 sm:text-2xl">
                {q.question}
              </h2>
            </div>

            {/* Options */}
            <div className="mt-7 grid gap-3">
              {q.options.map((o, i) => {
                const selected = picked === i;
                const correct = i === q.answerIndex;

                let style =
                  "border-slate-200 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50";

                if (picked !== null) {
                  if (correct) {
                    style = "border-green-400 bg-green-50 text-green-800";
                  } else if (selected) {
                    style = "border-red-400 bg-red-50 text-red-800";
                  } else {
                    style = "border-slate-200 bg-slate-50 text-slate-400";
                  }
                }

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => choose(i)}
                    disabled={picked !== null}
                    className={`flex items-center gap-4 rounded-xl border p-4 text-left text-sm font-medium transition ${style}`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="flex-1">{o}</span>
                    {picked !== null && correct && (
                      <span className="font-bold text-green-600">✓</span>
                    )}
                    {picked !== null && selected && !correct && (
                      <span className="font-bold text-red-600">✕</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Answer Explanation */}
            {picked !== null && (
              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
                <p className={`font-semibold ${picked === q.answerIndex ? "text-green-700" : "text-red-600"}`}>
                  {picked === q.answerIndex ? "Correct answer! 🎉" : "Not quite! Keep learning."}
                </p>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {q.explanation}
                </p>

                {error && (
                  <p role="alert" className="mt-3 text-sm text-red-600">
                    {error}
                  </p>
                )}

                <button
                  onClick={next}
                  className="mt-5 w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 sm:w-auto"
                >
                  {index + 1 === questions.length ? "View Results →" : "Next Question →"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Final Score */}
        {finished && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-indigo-50 text-4xl">
              🏆
            </div>

            <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-indigo-600">
              Quiz completed
            </p>

            <h2 className="mt-2 text-3xl font-bold text-slate-900">
              Great work!
            </h2>

            <p className="mt-3 text-slate-500">
              You scored {score} out of {questions.length} questions.
            </p>

            <div className="mx-auto mt-7 max-w-xs">
              <p className="text-5xl font-bold text-indigo-600">
                {Math.round((score / questions.length) * 100)}%
              </p>
              <p className="mt-2 text-sm text-slate-500">Your accuracy</p>
            </div>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                onClick={restart}
                className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Try another quiz
              </button>

              <button
                onClick={() => {
                  setQuestions(null);
                  setError("");
                }}
                className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Choose another topic
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
