import { useState } from 'react';
import type { DailyOccupancyPoint } from '../types/warehouse';

interface OccupancyChartProps {
  data: DailyOccupancyPoint[];
}

export function OccupancyChart({ data }: OccupancyChartProps) {
  const [activeDate, setActiveDate] = useState<string | null>(
    data[data.length - 1]?.date ?? null
  );

  const selectedPoint =
    data.find((d) => d.date === activeDate) ?? data[data.length - 1] ?? null;

  const chartHeight = 200;
  const maxCap = 24;
  const barAreaTop = 20;
  const barMaxHeight = 148;
  const colWidth = 76;
  const svgWidth = Math.max(data.length * colWidth + 46, 560);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', gap: '1rem', fontSize: '0.84rem', fontWeight: 600 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span className="legend-swatch occupied" />
            Occupied Slots
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span className="legend-swatch free" />
            Free Capacity
          </span>
        </div>

        {selectedPoint && (
          <div
            style={{
              fontSize: '0.84rem',
              background: '#f8fafc',
              border: '1px solid var(--border-light)',
              borderRadius: '6px',
              padding: '0.35rem 0.65rem',
            }}
            data-testid="chart-selected-summary"
          >
            <strong>{selectedPoint.label}</strong> ({selectedPoint.date}):{' '}
            <span style={{ color: '#991b1b', fontWeight: 700 }}>
              {selectedPoint.occupied_count} occupied
            </span>{' '}
            /{' '}
            <span style={{ color: '#065f46', fontWeight: 700 }}>
              {selectedPoint.free_count} free
            </span>{' '}
            ({selectedPoint.occupancy_percentage}%)
          </div>
        )}
      </div>

      <div style={{ overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${svgWidth} ${chartHeight + 24}`}
          width="100%"
          style={{ minWidth: 460, maxHeight: 260, display: 'block' }}
          role="img"
          aria-label="7-day warehouse occupancy and free capacity stacked bar chart"
          data-testid="occupancy-7day-chart"
        >
          {[0, 6, 12, 18, 24].map((tick) => {
            const y = barAreaTop + barMaxHeight - (tick / maxCap) * barMaxHeight;
            return (
              <g key={tick}>
                <line
                  x1={34}
                  x2={svgWidth - 10}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                />
                <text
                  x={26}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#64748b"
                  fontWeight={600}
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {data.map((point, idx) => {
            const x = 48 + idx * colWidth;
            const barWidth = 42;
            const occupiedH = (point.occupied_count / maxCap) * barMaxHeight;
            const freeH = (point.free_count / maxCap) * barMaxHeight;
            const freeY = barAreaTop;
            const occupiedY = barAreaTop + freeH;
            const isSelected = selectedPoint?.date === point.date;

            return (
              <g
                key={point.date}
                style={{ cursor: 'pointer' }}
                onClick={() => setActiveDate(point.date)}
                onMouseEnter={() => setActiveDate(point.date)}
                data-testid={`chart-bar-${point.date}`}
              >
                <rect
                  x={x}
                  y={freeY}
                  width={barWidth}
                  height={freeH}
                  fill="#a7f3d0"
                  stroke={isSelected ? '#0f172a' : '#10b981'}
                  strokeWidth={isSelected ? 1.5 : 1}
                  rx={3}
                />
                <rect
                  x={x}
                  y={occupiedY}
                  width={barWidth}
                  height={occupiedH}
                  fill="#f87171"
                  stroke={isSelected ? '#0f172a' : '#dc2626'}
                  strokeWidth={isSelected ? 1.5 : 1}
                  rx={3}
                />
                {point.occupied_count > 0 && (
                  <text
                    x={x + barWidth / 2}
                    y={occupiedY + Math.max(occupiedH / 2 + 4, 12)}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={700}
                    fill="#7f1d1d"
                  >
                    {point.occupied_count}
                  </text>
                )}
                {point.free_count > 0 && (
                  <text
                    x={x + barWidth / 2}
                    y={freeY + Math.max(freeH / 2 + 4, 12)}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={700}
                    fill="#065f46"
                  >
                    {point.free_count}
                  </text>
                )}
                <text
                  x={x + barWidth / 2}
                  y={barAreaTop + barMaxHeight + 18}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={point.is_live_today ? 700 : 500}
                  fill={point.is_live_today ? '#1d4ed8' : '#334155'}
                >
                  {point.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
