import { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { useEffect, useState } from 'react';

interface StatsCardProps {
  icon: LucideIcon;
  label: string;
  value: number;
  subtitle: string;
  trend?: number;
  iconColor: string;
  iconBgColor: string;
  delay?: number;
}

export const StatsCard = ({
  icon: Icon,
  label,
  value,
  subtitle,
  trend,
  iconColor,
  iconBgColor,
  delay = 0,
}: StatsCardProps) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const duration = 1000;
    const steps = 60;
    const increment = value / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      whileHover={{ y: -4, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
      className="bg-white rounded-xl p-6 shadow-sm border border-[#E5E7EB] hover:border-[#2563EB]/20 transition-all"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-[#6B7280] mb-2">{label}</p>
          <div className="flex items-baseline gap-2 mb-1">
            <h3 className="text-3xl font-bold text-[#1F2937]">
              {count.toLocaleString()}
            </h3>
          </div>
          <p className="text-xs text-[#6B7280]">{subtitle}</p>
          
          {trend !== undefined && (
            <div className="flex items-center gap-1 mt-3">
              {trend > 0 ? (
                <TrendingUp className="w-4 h-4 text-[#10B981]" />
              ) : (
                <TrendingDown className="w-4 h-4 text-[#EF4444]" />
              )}
              <span className={`text-sm font-medium ${trend > 0 ? 'text-[#10B981]' : 'text-[#EF4444]'}`}>
                {Math.abs(trend)}%
              </span>
              <span className="text-xs text-[#6B7280]">from last week</span>
            </div>
          )}
        </div>

        <div 
          className="w-12 h-12 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: iconBgColor }}
        >
          <Icon className="w-6 h-6" style={{ color: iconColor }} />
        </div>
      </div>
    </motion.div>
  );
};
