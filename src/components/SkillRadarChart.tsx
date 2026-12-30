import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const SkillScoreChart: React.FC<{
  scores: Record<string, number>;
  height?: number;
}> = ({ scores, height = 240 }) => {
  const data = Object.entries(scores).map(([name, value]) => ({
    name: name.replace('Reporting and Discipline', 'Reporting').replace('Market Understanding', 'Market').replace('Product Knowledge', 'Product').replace('Sales Negotiation', 'Negotiation'),
    fullName: name,
    score: Math.round(value),
  }));

  if (data.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-slate-500">
        No category scores recorded yet.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} unit="%" />
          <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 12, fill: '#142B4A' }} />
          <Tooltip
            formatter={(val) => [`${val}%`, 'Score']}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
            contentStyle={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '10px',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="score" fill="#0D9488" radius={[0, 6, 6, 0]} barSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
