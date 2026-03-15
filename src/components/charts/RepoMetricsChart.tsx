import { useState, useEffect, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Star, GitFork, GitPullRequest, CircleDot, Upload, AlertCircle, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

// --- Types ---
export interface RepoMetricData {
  created_date: string;
  star_count: number;
  fork_count: number;
  pr_count: number;
  issues_count: number;
  push_count: number;
}

interface RepoMetricsChartProps {
  repoId: string;
}

// --- Constants (지표 설정) ---
const METRICS_CONFIG = [
  { key: 'star_count', label: 'Star', color: '#f59e0b', icon: Star },
  { key: 'fork_count', label: 'Fork', color: '#3b82f6', icon: GitFork },
  { key: 'pr_count', label: 'PR', color: '#a855f7', icon: GitPullRequest },
  { key: 'issues_count', label: 'Issue', color: '#ef4444', icon: CircleDot },
  { key: 'push_count', label: 'Push', color: '#22c55e', icon: Upload },
] as const;

type MetricKey = typeof METRICS_CONFIG[number]['key'];

// --- Custom Tooltip Component ---
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-4 rounded-xl shadow-xl border border-slate-200">
        <p className="text-sm font-bold text-slate-800 mb-3">{label}</p>
        <div className="space-y-2">
          {payload.map((entry: any, index: number) => {
            const config = METRICS_CONFIG.find(c => c.key === entry.dataKey);
            const Icon = config?.icon || CircleDot;
            return (
              <div key={index} className="flex items-center gap-2 text-sm">
                <Icon size={16} color={entry.color} strokeWidth={2.5} />
                <span className="font-medium text-slate-600 w-12">
                  {config?.label}
                </span>
                <span className="font-bold text-slate-900 ml-auto">
                  {entry.value.toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
};

// --- Main Component ---
export function RepoMetricsChart({ repoId }: RepoMetricsChartProps) {
  const [data, setData] = useState<RepoMetricData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // 기본적으로 Star를 제외한 나머지 지표를 활성화 상태로 둡니다.
  const [activeMetrics, setActiveMetrics] = useState<Set<MetricKey>>(
    new Set(METRICS_CONFIG.map(m => m.key).filter(key => key !== 'star_count'))
  );

  // 데이터 로드
  useEffect(() => {
    const fetchMetrics = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const { data: rpcData, error: rpcError } = await supabase.rpc(
          'get_repo_metrics_last_7_days',
          { p_repo_id: parseInt(repoId, 10) } 
        );

        if (rpcError) throw rpcError;
        setData(rpcData || []);
      } catch (err: any) {
        console.error('Failed to fetch repo metrics:', err);
        setError(err.message || '데이터를 불러오는 중 오류가 발생했습니다.');
      } finally {
        setIsLoading(false);
      }
    };

    if (repoId) {
      fetchMetrics();
    }
  }, [repoId]);

  // 차트용 데이터 포맷팅 (MM/DD)
  const chartData = useMemo(() => {
    return data.map(item => {
      const date = new Date(item.created_date);
      const formattedDate = `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
      return {
        ...item,
        formattedDate,
      };
    }).reverse(); 
  }, [data]);

  // 지표 토글 핸들러
  const toggleMetric = (key: MetricKey) => {
    setActiveMetrics(prev => {
      const newSet = new Set(prev);
      if (newSet.has(key)) {
        if (newSet.size > 1) newSet.delete(key); 
      } else {
        newSet.add(key);
      }
      return newSet;
    });
  };

  return (
    <Card className="border-slate-200 shadow-sm overflow-hidden">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
        <div>
          <CardTitle className="text-xl font-bold text-slate-900">Activity Trends</CardTitle>
          <p className="text-sm text-slate-500 mt-1">최근 7일간의 레포지토리 지표 흐름</p>
        </div>

        {/* Metric Selection Chips */}
        <div className="flex flex-wrap gap-2">
          {METRICS_CONFIG.map(({ key, label, color, icon: Icon }) => {
            const isActive = activeMetrics.has(key);
            return (
              <button
                key={key}
                onClick={() => toggleMetric(key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 border ${
                  isActive
                    ? 'bg-slate-100 border-transparent shadow-sm'
                    : 'bg-transparent border-slate-200 text-slate-400 opacity-60 hover:opacity-100'
                }`}
                style={{ color: isActive ? color : undefined }}
              >
                <Icon size={14} />
                {label}
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="pt-0 relative min-h-[400px]">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/50 backdrop-blur-sm rounded-xl">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-2" />
            <span className="text-sm text-slate-500 font-medium">데이터를 분석 중...</span>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50 rounded-xl border border-red-50">
            <AlertCircle className="w-8 h-8 text-red-500 mb-2" />
            <span className="text-sm text-red-600 font-medium">{error}</span>
          </div>
        )}

        {!isLoading && !error && chartData.length === 0 && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50/50 rounded-xl border border-slate-100 border-dashed m-6">
            <span className="text-sm text-slate-500 font-medium">최근 7일간의 지표 데이터가 없습니다.</span>
          </div>
        )}

        {!isLoading && !error && chartData.length > 0 && (
          <div className="h-[350px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  {METRICS_CONFIG.map(({ key, color }) => (
                    <linearGradient key={`color-${key}`} id={`color-${key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={color} stopOpacity={0.2} />
                      <stop offset="95%" stopColor={color} stopOpacity={0} />
                    </linearGradient>
                  ))}
                </defs>

                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="formattedDate" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                />
                <Tooltip content={<CustomTooltip />} />

                {METRICS_CONFIG.map(({ key, color }) => (
                  activeMetrics.has(key) && (
                    <Area
                      key={key}
                      type="monotone"
                      dataKey={key}
                      stroke={color}
                      strokeWidth={3}
                      fillOpacity={1}
                      fill={`url(#color-${key})`}
                      activeDot={{ r: 6, strokeWidth: 0, fill: color }}
                    />
                  )
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
