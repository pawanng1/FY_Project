import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { supabase } from '../../utils/supabase';

const CATEGORY_COLORS: Record<string, string> = {
  pothole: '#2563EB',
  garbage: '#10B981',
  broken_streetlight: '#F59E0B',
  water_leakage: '#06B6D4',
  damaged_road: '#EF4444',
  illegal_dumping: '#8B5CF6',
  other: '#6B7280',
};

const CATEGORY_LABELS: Record<string, string> = {
  pothole: 'Pothole',
  garbage: 'Garbage',
  broken_streetlight: 'Streetlight',
  water_leakage: 'Water Leakage',
  damaged_road: 'Damaged Road',
  illegal_dumping: 'Illegal Dumping',
  other: 'Other',
};

interface CategoryPoint {
  name: string;
  value: number;
  color: string;
}

export const CategoryDistributionChart = () => {
  const [data, setData] = useState<CategoryPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const { data: complaints, error } = await supabase
        .from('complaints')
        .select('category');

      if (!error && complaints) {
        const counts = new Map<string, number>();
        for (const c of complaints) {
          const cat = c.category || 'other';
          counts.set(cat, (counts.get(cat) || 0) + 1);
        }

        const chartData: CategoryPoint[] = Array.from(counts.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([cat, value]) => ({
            name: CATEGORY_LABELS[cat] || cat,
            value,
            color: CATEGORY_COLORS[cat] || '#6B7280',
          }));

        setData(chartData);
      }
      setLoading(false);
    };

    fetchData();

    // Real-time subscription
    const channel = supabase
      .channel('category-chart')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'complaints' }, fetchData)
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-[#E5E7EB]">
      <h3 className="text-lg font-semibold text-[#1F2937] mb-6">Complaints by Category</h3>

      {loading ? (
        <div className="h-[300px] flex items-center justify-center text-[#6B7280]">
          Loading chart data...
        </div>
      ) : data.length === 0 ? (
        <div className="h-[300px] flex items-center justify-center text-[#6B7280]">
          No complaints yet
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={2}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                }}
                formatter={(value: number) => [value, 'Complaints']}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="mt-4 space-y-2">
            {data.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-[#6B7280]">{item.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-[#1F2937]">{item.value}</span>
                  <span className="text-[#6B7280]">
                    ({total > 0 ? Math.round((item.value / total) * 100) : 0}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
