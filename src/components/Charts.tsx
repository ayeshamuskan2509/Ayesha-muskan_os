import React from 'react';
import type { ReadinessDimension, ScoreHistoryPoint, SkillNode } from '../types/career';

export const ReadinessDimensionBars: React.FC<{
  dimensions: ReadinessDimension[];
}> = ({ dimensions }) => {
  return (
    <div className="space-y-3.5">
      {dimensions.map((dim) => {
        const value = dim.score ?? 0;
        return (
          <div key={dim.key} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-medium text-slate-800 truncate">
                  {dim.label}
                </span>
                <span className="text-slate-400">·</span>
                <span
                  className={
                    dim.assessed ? 'text-slate-500' : 'text-amber-700 font-medium'
                  }
                >
                  {dim.statusLabel}
                </span>
              </div>
              <span className="font-mono text-slate-900 tabular-nums shrink-0">
                {dim.assessed ? `${value}/100` : '—'}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              {dim.assessed ? (
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    value >= 75
                      ? 'bg-[#16A34A]'
                      : value >= 50
                      ? 'bg-[#4338CA]'
                      : 'bg-[#D97706]'
                  }`}
                  style={{ width: `${value}%` }}
                />
              ) : (
                <div className="h-full w-full bg-slate-100" />
              )}
            </div>
            <div className="text-[11px] text-slate-500">{dim.evidence}</div>
          </div>
        );
      })}
    </div>
  );
};

export const ScoreTrendChart: React.FC<{
  history: ScoreHistoryPoint[];
}> = ({ history }) => {
  if (history.length === 0) {
    return (
      <div className="flex h-36 items-center justify-center text-xs text-slate-500">
        Score history will appear after your first activity or assessment.
      </div>
    );
  }

  const width = 460;
  const height = 140;
  const padX = 20;
  const padY = 18;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = history.map((pt, idx) => {
    const x =
      history.length === 1
        ? padX + plotW / 2
        : padX + (idx / (history.length - 1)) * plotW;
    const y = padY + plotH - (Math.min(100, Math.max(0, pt.overallScore)) / 100) * plotH;
    return { x, y, score: pt.overallScore, date: pt.recordedAt.slice(5, 10) };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-36 overflow-visible"
        role="img"
        aria-label="Career readiness score trend over time"
      >
        {[0, 50, 100].map((tick) => {
          const y = padY + plotH - (tick / 100) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-700"
                strokeDasharray="3 3"
              />
              <text
                x={4}
                y={y + 3}
                fontSize="9"
                className="fill-slate-500 dark:fill-slate-400"
                fontFamily="JetBrains Mono, monospace"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {points.length > 1 && (
          <polyline
            fill="none"
            className="stroke-[#4338CA] dark:stroke-indigo-400"
            strokeWidth="2.25"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polyline}
          />
        )}

        {points.map((p, idx) => (
          <g key={idx}>
            <circle
              cx={p.x}
              cy={p.y}
              r="4"
              className="fill-white dark:fill-[#0F172A] stroke-[#4338CA] dark:stroke-indigo-400"
              strokeWidth="2"
            />
            <text
              x={p.x}
              y={p.y - 9}
              textAnchor="middle"
              fontSize="9"
              className="fill-slate-900 dark:fill-slate-100"
              fontFamily="JetBrains Mono, monospace"
            >
              {p.score}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export const SkillGapBarChart: React.FC<{ skills: SkillNode[] }> = ({ skills }) => {
  return (
    <div className="space-y-3">
      {skills.map((sk) => {
        const current = sk.proficiencyLevel ?? 0;
        const assessed = typeof sk.proficiencyLevel === 'number';
        return (
          <div key={sk.id} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-800">{sk.name}</span>
              <span className="font-mono text-slate-600 tabular-nums">
                {assessed ? `${current}%` : 'Unassessed'} / {sk.targetLevel}% target
              </span>
            </div>
            <div className="relative h-2.5 w-full rounded-full bg-slate-100">
              {/* Target Marker */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-slate-900/50 dark:bg-slate-200/70 z-10"
                style={{ left: `${Math.min(100, sk.targetLevel)}%` }}
                title={`Required: ${sk.targetLevel}%`}
              />
              {assessed && (
                <div
                  className={`h-full rounded-full ${
                    current >= sk.targetLevel ? 'bg-[#16A34A]' : 'bg-[#4F46E5]'
                  }`}
                  style={{ width: `${Math.min(100, current)}%` }}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
