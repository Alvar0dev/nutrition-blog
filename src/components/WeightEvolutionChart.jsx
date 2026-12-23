import { useId, useMemo } from 'react';
import { buildWeightChartModel } from '../lib/clientPortalHelpers.js';

function selectVisibleLabelIndices(totalPoints) {
  if (totalPoints <= 6) {
    return new Set(Array.from({ length: totalPoints }, (_, idx) => idx));
  }
  const indices = new Set([0, totalPoints - 1]);
  const step = Math.ceil((totalPoints - 1) / 4);
  for (let i = step; i < totalPoints - 1; i += step) {
    indices.add(i);
  }
  return indices;
}

export default function WeightEvolutionChart({ checkIns = [], targetWeightKg = null }) {
  const gradientId = useId();
  const model = useMemo(
    () => buildWeightChartModel(checkIns, { targetWeightKg, width: 640, height: 220, maxPoints: 12 }),
    [checkIns, targetWeightKg]
  );

  const visibleLabels = useMemo(
    () => selectVisibleLabelIndices(model.points.length),
    [model.points.length]
  );

  const ariaSummary = model.hasData
    ? `Gráfico de evolución de peso con ${model.points.length} ${
        model.points.length === 1 ? 'registro' : 'registros'
      }. Rango entre ${model.minWeightKg} kg y ${model.maxWeightKg} kg.${
        model.targetLine ? ` Meta definida en ${model.targetLine.weightKg} kg.` : ''
      }`
    : 'Gráfico de evolución de peso sin registros todavía.';

  return (
    <section
      aria-label="Evolución de peso"
      data-weight-chart
      className="rounded-xl border border-silver/25 bg-accent/5 p-5 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg text-silver">EVOLUCIÓN DE PESO</h3>
          <p className="text-xs text-gray-300 mt-0.5">
            {model.hasData
              ? `Últimos ${model.points.length} ${
                  model.points.length === 1 ? 'check-in registrado' : 'check-ins registrados'
                } · Rango ${model.minWeightKg}–${model.maxWeightKg} kg`
              : 'Visualiza tu tendencia automáticamente a medida que guardas tus check-ins.'}
          </p>
        </div>

        {model.hasData && (
          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-300">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full bg-primary-light"
              />
              Peso (kg)
            </span>
            {model.targetLine && (
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <span
                  aria-hidden="true"
                  className="inline-block w-4 border-t-2 border-dashed border-emerald-400"
                />
                Meta ({model.targetLine.weightKg} kg)
              </span>
            )}
          </div>
        )}
      </div>

      {!model.hasData ? (
        <div className="rounded-lg border border-dashed border-silver/25 bg-secondary/60 px-4 py-6 text-center text-xs sm:text-sm text-gray-300">
          Registra tu primer check-in para ver tu evolución de peso en este gráfico.
        </div>
      ) : (
        <div className="space-y-2">
          <div className="w-full overflow-hidden rounded-lg bg-secondary/60 border border-silver/15 p-2">
            <svg
              role="img"
              aria-label={ariaSummary}
              viewBox={`0 0 ${model.width} ${model.height}`}
              className="w-full h-auto block"
            >
              <title>Evolución de peso</title>
              <desc>{ariaSummary}</desc>

              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F05252" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#F05252" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal reference grid + Y-axis labels */}
              {model.yTicks.map((tick) => (
                <g key={tick.label}>
                  <line
                    x1={model.padding.left}
                    y1={tick.y}
                    x2={model.width - model.padding.right}
                    y2={tick.y}
                    stroke="rgba(192, 192, 192, 0.18)"
                    strokeWidth="1"
                  />
                  <text
                    x={model.padding.left - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    fill="#D1D5DB"
                    fontSize="11"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {/* Optional target weight dashed reference */}
              {model.targetLine && (
                <g>
                  <line
                    x1={model.padding.left}
                    y1={model.targetLine.y}
                    x2={model.width - model.padding.right}
                    y2={model.targetLine.y}
                    stroke="#34D399"
                    strokeWidth="1.5"
                    strokeDasharray="6 4"
                  />
                  <text
                    x={model.padding.left + 6}
                    y={Math.max(14, model.targetLine.y - 6)}
                    textAnchor="start"
                    fill="#6EE7B7"
                    fontSize="11"
                    fontWeight="600"
                  >
                    Meta {model.targetLine.weightKg} kg
                  </text>
                </g>
              )}

              {/* Area gradient fill and weight line */}
              {model.areaPath && <path d={model.areaPath} fill={`url(#${gradientId})`} />}

              {model.points.length >= 2 && (
                <polyline
                  fill="none"
                  stroke="#F05252"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={model.polylinePoints}
                />
              )}

              {/* Data points + X-axis labels */}
              {model.points.map((point, index) => {
                const isLatest = index === model.points.length - 1;
                return (
                  <g key={point.id}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={isLatest ? 5.5 : 4}
                      fill={isLatest ? '#FFFFFF' : '#F05252'}
                      stroke="#F05252"
                      strokeWidth={isLatest ? 2.5 : 1.5}
                    >
                      <title>{`${point.date}: ${point.weightKg} kg`}</title>
                    </circle>

                    {isLatest && (
                      <text
                        x={Math.min(model.width - model.padding.right - 4, Math.max(model.padding.left + 20, point.x))}
                        y={Math.max(14, point.y - 10)}
                        textAnchor={model.points.length > 1 ? 'end' : 'middle'}
                        fill="#FFFFFF"
                        fontSize="12"
                        fontWeight="700"
                      >
                        {`${point.weightKg} kg`}
                      </text>
                    )}

                    {visibleLabels.has(index) && (
                      <text
                        x={point.x}
                        y={model.height - 10}
                        textAnchor={
                          index === 0 && model.points.length > 1
                            ? 'start'
                            : isLatest && model.points.length > 1
                              ? 'end'
                              : 'middle'
                        }
                        fill="#D1D5DB"
                        fontSize="11"
                      >
                        {point.shortLabel}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {model.points.length === 1 && (
            <p className="text-xs text-gray-300">
              Añade un segundo check-in en otra fecha para trazar tu línea de tendencia.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
