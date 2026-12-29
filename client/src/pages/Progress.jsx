import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api.js";

export default function Progress() {
  const [data, setData] = useState({ topics: [], reviseNext: [] });
  useEffect(() => { api.get("/study/mastery").then((r) => setData(r.data)); }, []);

  return (
    <div className="p-6 max-w-3xl">
      <h1 className="font-serif text-2xl font-semibold">Progress</h1>

      {data.topics.length === 0 ? (
        <p className="mt-4 text-sm text-slate">No quiz results yet. Take a quiz and your accuracy by topic shows up here.</p>
      ) : (
        <>
          {data.reviseNext.length > 0 && (
            <p className="mt-4">
              Revise next: <strong>{data.reviseNext.map((t) => t.topic).join(", ")}</strong>
            </p>
          )}
          <div className="mt-6 h-72 bg-sheet border border-line p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topics}>
                <CartesianGrid stroke="#d3d9e5" vertical={false} />
                <XAxis dataKey="topic" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v, _n, p) => [`${v}% (${p.payload.correct}/${p.payload.attempts})`, "Accuracy"]} />
                <Bar dataKey="accuracy">
                  {data.topics.map((t) => <Cell key={t.topic} fill={t.accuracy < 70 ? "#b3382c" : "#1f7a5c"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
