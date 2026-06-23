"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function TrendChart({
  data,
  lines,
  height = 240
}: {
  data: Array<Record<string, string | number | null>>;
  lines: Array<{ key: string; name: string; color: string }>;
  height?: number;
}) {
  return (
    <div className="w-full overflow-x-auto">
      <div style={{ minWidth: 520, height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -14 }}>
            <CartesianGrid stroke="rgba(142,167,184,0.16)" />
            <XAxis dataKey="date" stroke="#8EA7B8" tick={{ fontSize: 11 }} />
            <YAxis stroke="#8EA7B8" tick={{ fontSize: 11 }} domain={[0, 10]} />
            <Tooltip contentStyle={{ background: "#0B111A", border: "1px solid rgba(35,240,199,0.22)", color: "#EAF6FF" }} />
            <Legend />
            {lines.map((line) => (
              <Line key={line.key} type="monotone" dataKey={line.key} name={line.name} stroke={line.color} strokeWidth={2} dot={{ r: 2 }} connectNulls={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
