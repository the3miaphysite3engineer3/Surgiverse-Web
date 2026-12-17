import React from 'react';
import './MyringotomyTrends.css';

// Recorded values from the manuscript's six-panel figure, in attempt order.
const metrics = [
  { title: 'Mean score', unit: '', max: 115, values: [45,55,63,70,76,81,85,89,92,95] },
  { title: 'Mean completion time', unit: ' s', max: 210, values: [195,180,168,157,148,139,131,124,118,112] },
  { title: 'Incisions in range', unit: '%', max: 100, values: [10,15,19,23,27,32,38,44,50,55] },
  { title: 'Students who reached 115', unit: '', max: 36, values: [0,0,1,2,3,5,8,11,14,18], cumulative: true },
];
const students = [
  [35,45,55,65,75,85,85,95,105,115],
  [55,45,65,75,85,75,85,95,95,105],
  [45,55,55,65,75,85,75,85,95,95],
  [65,75,85,85,95,95,105,115,105,115],
  [25,35,45,55,65,65,75,75,85,85],
];
const colors = ['var(--r-heads)', 'var(--r-reviewer)', 'var(--r-baseline)', '#16a34a', '#e34978'];

function Plot({ series, max, cumulative }) {
  const x = i => 40 + i * 31;
  const y = v => 120 - v * 108 / max;
  return (
    <svg viewBox="0 0 332 148" aria-hidden="true">
      {[0, Math.round(max / 2), max].map(v => (
        <g key={v}>
          <text x="30" y={y(v)+4} textAnchor="end">{v}</text>
          <path d={`M36 ${y(v)} H325`} stroke="currentColor" opacity=".2" />
        </g>
      ))}
      {series[0].map((_, i) => <text key={i} x={x(i)} y="140" textAnchor="middle">{i+1}</text>)}
      {series.map((row, k) => (
        <g key={k} fill={colors[k]} stroke={colors[k]}>
          <path fill="none" strokeWidth="2.5" strokeLinejoin="round"
            d={row.map((v,i) => !i ? `M40 ${y(v)}` : cumulative ? `H${x(i)} V${y(v)}` : `L${x(i)} ${y(v)}`).join(' ')} />
          {row.map((v,i) => <circle key={i} cx={x(i)} cy={y(v)} r="3"><title>Attempt {i+1} · {v}</title></circle>)}
        </g>
      ))}
    </svg>
  );
}

export default function MyringotomyTrends() {
  return (
    <section className="ent-trends" id="myringotomy-trends">
      <h4>Myringotomy across the first ten attempts</h4>
      <p>Mean scores rose by 50 points as students finished 83 seconds faster on average.
        By attempt ten, half of the 36 students had earned 115 at least once.
        These results describe simulator performance. Transfer to clinical practice remains untested.</p>
      <div className="ent-plots">
        {metrics.map(({ title, values, unit, max, cumulative }) => (
          <figure key={title}>
            <figcaption>{title}{cumulative && ' · cumulative'}
              <strong>{values[0]}{unit} → {values[9]}{unit}</strong>
            </figcaption>
            <Plot series={[values]} max={max} cumulative={cumulative} />
          </figure>
        ))}
        <figure>
          <figcaption>Individual scores · five students</figcaption>
          <Plot series={students} max={115} />
        </figure>
        <figure>
          <figcaption>All attempts · scoring ranges</figcaption>
          {['Below', 'Within', 'Above'].map((label,i) => (
            <div className="ent-bars" key={label}>
              {label}
              {[[4.5,14.5,81],[45.8,29.3,24.9]].map((rates,k) => (
                <div key={k}>{k ? 'Length' : 'Time'}
                  <span style={{width: rates[i]+'%', background: colors[k]}} />{rates[i]}%
                </div>
              ))}
            </div>
          ))}
        </figure>
      </div>
      <p>Horizontal axes show attempt number. The simulator accepts times of 88.2–107.8 seconds
        and incision lengths of 0.1420–0.1736 Unity units. Overall, 77 of 530 attempts and
        397 of 1,355 measurable incisions fell within their respective ranges. Length rates exclude
        485 unmeasurable tear cycles.</p>
      <details>
        <summary>View values by attempt</summary>
        <div className="ent-table">
          <table>
            <thead><tr><th>Attempt</th>{metrics.map(m => <th key={m.title}>{m.title}</th>)}
              {students.map((_,i) => <th key={i}>Student {i+1}</th>)}</tr></thead>
            <tbody>{metrics[0].values.map((_,i) => (
              <tr key={i}><th scope="row">{i+1}</th>
                {metrics.map(m => <td key={m.title}>{m.values[i]}{m.unit}</td>)}
                {students.map((s,k) => <td key={k}>{s[i]}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
