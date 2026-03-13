import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, LineChart, Line, Legend
} from 'recharts'

const AXES = [
  { key: 'visual', label: 'Visuel' },
  { key: 'code', label: 'Code' },
  { key: 'security', label: 'Sécurité' },
  { key: 'logic', label: 'Logique' },
]

export function ScoreRadar({ outputs = [] }) {
  const data = AXES.map(a => {
    const point = { axis: a.label }
    outputs.forEach(o => {
      const scores = o.judge_score ?? o.manual_score ?? {}
      point[o.model_name] = scores[a.key] ?? 0
    })
    return point
  })

  const colors = ['#e8e8e8', '#888888', '#555555', '#333333', '#aaaaaa', '#666666']

  return (
    <ResponsiveContainer width="100%" height={260}>
      <RadarChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
        <PolarGrid stroke="#2a2a2a" />
        <PolarAngleAxis
          dataKey="axis"
          tick={{ fill: '#666', fontSize: 11, fontFamily: 'DM Sans' }}
        />
        {outputs.map((o, i) => (
          <Radar
            key={o.model_id}
            name={o.model_name}
            dataKey={o.model_name}
            stroke={colors[i % colors.length]}
            fill={colors[i % colors.length]}
            fillOpacity={0.06}
            strokeWidth={1.5}
          />
        ))}
        <Legend
          wrapperStyle={{ fontSize: 11, color: '#888', fontFamily: 'DM Sans' }}
        />
      </RadarChart>
    </ResponsiveContainer>
  )
}

export function ScoreBar({ outputs = [] }) {
  const data = outputs.map(o => ({
    name: o.model_name.split(' ').slice(0, 2).join(' '),
    Visuel: o.judge_score?.visual ?? 0,
    Code: o.judge_score?.code ?? 0,
    Sécurité: o.judge_score?.security ?? 0,
    Logique: o.judge_score?.logic ?? 0,
    Moyenne: o.judge_average ?? 0,
  }))

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" />
        <XAxis dataKey="name" tick={{ fill: '#666', fontSize: 10 }} />
        <YAxis domain={[0, 10]} tick={{ fill: '#666', fontSize: 10 }} />
        <Tooltip
          contentStyle={{ background: '#111', border: '1px solid #2a2a2a', borderRadius: 4, fontSize: 11 }}
          labelStyle={{ color: '#e8e8e8' }}
          itemStyle={{ color: '#aaa' }}
        />
        <Bar dataKey="Moyenne" fill="#e8e8e8" radius={[2, 2, 0, 0]} maxBarSize={32} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function ProgressionChart({ sessions = [] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={sessions} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" />
        <XAxis dataKey="round" tick={{ fill: '#666', fontSize: 10 }} />
        <YAxis domain={[0, 10]} tick={{ fill: '#666', fontSize: 10 }} />
        <Tooltip
          contentStyle={{ background: '#111', border: '1px solid #2a2a2a', borderRadius: 4, fontSize: 11 }}
          labelStyle={{ color: '#e8e8e8' }}
          itemStyle={{ color: '#aaa' }}
        />
        {sessions[0] &&
          Object.keys(sessions[0])
            .filter(k => k !== 'round')
            .map((key, i) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                stroke={['#e8e8e8', '#888', '#555', '#aaa', '#666'][i % 5]}
                strokeWidth={1.5}
                dot={false}
              />
            ))
        }
        <Legend wrapperStyle={{ fontSize: 11, color: '#888' }} />
      </LineChart>
    </ResponsiveContainer>
  )
}
