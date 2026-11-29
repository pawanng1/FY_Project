import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Button } from '../ui/button';
import { supabase } from '../../utils/supabase';

type FilterType = 'Week' | 'Month' | 'Year';

interface TrendPoint {
  date: string;
  complaints: number;
  resolved: number;
}

const getDayLabel = (dateStr: string) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { weekday: 'short' });
};

const getMonthDayLabel = (dateStr: string) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const getMonthLabel = (dateStr: string) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short' });
};

function groupByPeriod(complaints: any[], filter: FilterType): TrendPoint[] {
  const now = new Date();
  const map = new Map<string, { complaints: number; resolved: number }>();

  if (filter === 'Week') {
    // Last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      map.set(key, { complaints: 0, resolved: 0 });
    }
    for (const c of complaints) {
      const key = new Date(c.created_at).toISOString().split('T')[0];
      if (map.has(key)) {
        const entry = map.get(key)!;
        entry.complaints++;
        if (c.status === 'resolved' || c.status === 'Resolved') entry.resolved++;
      }
    }
    return Array.from(map.entries()).map(([key, val]) => ({
      date: getDayLabel(key),
      ...val,
    }));
  }

  if (filter === 'Month') {
    // Last 30 days, grouped into ~5-day buckets (6 data points)
    const buckets: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i * 5);
      const key = d.toISOString().split('T')[0];
      buckets.push(key);
      map.set(key, { complaints: 0, resolved: 0 });
    }

    for (const c of complaints) {
      const cd = new Date(c.created_at);
      const diffDays = Math.floor((now.getTime() - cd.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays > 30) continue;
      const bucketIdx = Math.floor(diffDays / 5);
      const bucketKey = buckets[Math.max(0, 5 - bucketIdx)];
      if (map.has(bucketKey)) {
        const entry = map.get(bucketKey)!;
        entry.complaints++;
        if (c.status === 'resolved' || c.status === 'Resolved') entry.resolved++;
      }
    }
    return Array.from(map.entries()).map(([key, val]) => ({
      date: getMonthDayLabel(key),
      ...val,
    }));
  }

  // Year — last 12 months
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now);
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    map.set(key, { complaints: 0, resolved: 0 });
  }
  for (const c of complaints) {
    const d = new Date(c.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (map.has(key)) {
      const entry = map.get(key)!;
      entry.complaints++;
      if (c.status === 'resolved' || c.status === 'Resolved') entry.resolved++;
    }
  }
  return Array.from(map.entries()).map(([key, val]) => ({
    date: getMonthLabel(key + '-01'),
    ...val,
  }));
}

export const ComplaintsTrendChart = () => {
  const [activeFilter, setActiveFilter] = useState<FilterType>('Week');
  const [data, setData] = useState<TrendPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const now = new Date();
      let fromDate = new Date(now);

      if (activeFilter === 'Week') fromDate.setDate(fromDate.getDate() - 7);
      else if (activeFilter === 'Month') fromDate.setDate(fromDate.getDate() - 30);
      else fromDate.setFullYear(fromDate.getFullYear() - 1);

      const { data: complaints, error } = await supabase
        .from('complaints')
        .select('created_at, status')
        .gte('created_at', fromDate.toISOString());

      if (!error && complaints) {
        setData(groupByPeriod(complaints, activeFilter));
      }
      setLoading(false);
    };

    fetchData();

    const channel = supabase
      .channel('trend-chart-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'complaints' }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeFilter]);

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-[#E5E7EB]">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-[#1F2937]">Complaint Trends</h3>
        <div className="flex gap-2">
          {(['Week', 'Month', 'Year'] as FilterType[]).map((filter) => (
            <Button
              key={filter}
              variant={activeFilter === filter ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveFilter(filter)}
              className={activeFilter === filter ? 'bg-[#2563EB] hover:bg-[#1E40AF]' : ''}
            >
              {filter}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-[300px] flex items-center justify-center text-[#6B7280]">
          Loading chart data...
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis
              dataKey="date"
              stroke="#6B7280"
              style={{ fontSize: '12px' }}
            />
            <YAxis
              stroke="#6B7280"
              style={{ fontSize: '12px' }}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '14px' }} />
            <Line
              type="monotone"
              dataKey="complaints"
              stroke="#2563EB"
              strokeWidth={2}
              dot={{ fill: '#2563EB', r: 4 }}
              activeDot={{ r: 6 }}
              name="Complaints"
            />
            <Line
              type="monotone"
              dataKey="resolved"
              stroke="#10B981"
              strokeWidth={2}
              dot={{ fill: '#10B981', r: 4 }}
              activeDot={{ r: 6 }}
              name="Resolved"
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};
