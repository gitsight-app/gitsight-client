import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { ExternalLink, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface RepoRankingHistoryData {
  record_time: string;
  star_count: number;
  star_rank: number;
  fork_count: number;
  fork_rank: number;
  time: string;
  display_star_rank: number; // For chart capping
  display_fork_rank: number; // For chart capping
}

interface RepoRankingHistoryChartProps {
  repoId: number | null;
  repoName: string;
  hideDetailButton?: boolean;
}

type ChartFilter = 'star' | 'fork';

const CustomDot = (props: { cx?: number; cy?: number; payload?: RepoRankingHistoryData; filter?: ChartFilter; stroke?: string }) => {
  const { cx, cy, payload, filter, stroke } = props;
  if (cx === undefined || cy === undefined || payload === undefined || filter === undefined) return null;
  // 필터에 따라 해당 랭킹 값을 확인
  const rank = filter === 'star' ? payload.star_rank : payload.fork_rank;

  if (rank >= 1 && rank <= 3) {
    const colors = {
      1: '#fbbf24', // Gold (amber-400)
      2: '#94a3b8', // Silver (slate-400)
      3: '#b45309', // Bronze (amber-700)
    };
    const color = colors[rank as keyof typeof colors];

    return (
      <g>
        <circle cx={cx} cy={cy} r={8} fill={color} stroke="#fff" strokeWidth={2} />
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fill="#fff"
          fontSize="10"
          fontWeight="bold"
        >
          {rank}
        </text>
      </g>
    );
  }
  return <circle cx={cx} cy={cy} r={3} fill="#fff" stroke={stroke} strokeWidth={1.5} />;
};

export const RepoRankingHistoryChart = ({ repoId, repoName, hideDetailButton = false }: RepoRankingHistoryChartProps) => {
  const navigate = useNavigate();
  const [metric, setMetric] = useState<ChartFilter>('star');

  const { data, isLoading, isError } = useQuery<RepoRankingHistoryData[]>({
    queryKey: ['repoRankingHistory', repoId],
    queryFn: async () => {
      if (!repoId) return [];
      const { data, error } = await supabase.rpc('get_repo_ranking_history', { p_repo_id: repoId });
      if (error) throw new Error(error.message);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const formattedData = (data || []).map((item: any) => {
        const d = new Date(item.record_time.replace(' ', 'T') + 'Z');
        const formattedTime = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        const formattedDate = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
        
        return {
          ...item,
          time: formattedTime, // Display time
          full_time: `${formattedDate} ${formattedTime}`, // For tooltip
          display_star_rank: item.star_rank > 20 ? 21 : item.star_rank,
          display_fork_rank: item.fork_rank > 20 ? 21 : item.fork_rank,
        };
      });
      
      // 명시적으로 시간(과거 -> 최신) 순으로 정렬하여 차트의 X축이 왼쪽에서 오른쪽으로 흐르도록 보장
      return formattedData.sort((a: any, b: any) => 
        new Date(a.record_time.replace(' ', 'T') + 'Z').getTime() - 
        new Date(b.record_time.replace(' ', 'T') + 'Z').getTime()
      );
    },
    enabled: !!repoId
  });

  const handleGoToDetail = () => {
    if (repoId) {
      navigate(`/repositories/${repoId}`);
    }
  };

  if (!repoId) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-400 p-6 text-center">
        <Star className="w-12 h-12 mb-4 opacity-20 text-yellow-500" />
        <p>레포지토리를 선택하면<br />상세 트렌드 그래프가 표시됩니다.</p>
      </div>
    );
  }

  const countKey = metric === 'star' ? 'star_count' : 'fork_count';
  const rankKey = metric === 'star' ? 'display_star_rank' : 'display_fork_rank';
  const themeColor = metric === 'star' ? '#f59e0b' : '#3b82f6';
  const labelPrefix = metric === 'star' ? 'Stars' : 'Forks';

  return (
    <div className="flex flex-col h-full">
      <CardHeader className="pb-4 flex flex-col space-y-4">
        <div className="flex flex-row items-start justify-between">
          <div className="w-[80%]">
            <CardTitle className="text-xl font-bold text-slate-900 truncate" title={repoName}>Trend History</CardTitle>
            <p className="text-sm text-slate-500 mt-1">시간별 {labelPrefix} 성장 및 랭킹 추이</p>
          </div>
          {!hideDetailButton && (
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 h-9 px-4"
              onClick={handleGoToDetail}
            >
              상세 보기 <ExternalLink className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>

        {/* Metric Toggle */}
        <div className="flex bg-slate-100 p-1 rounded-xl w-fit border border-slate-200">
          <button
            className={`px-6 py-2 text-sm font-bold rounded-lg transition-all ${metric === 'star' ? 'bg-white text-amber-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            onClick={() => setMetric('star')}
          >
            Stars
          </button>
          <button
            className={`px-6 py-2 text-sm font-bold rounded-lg transition-all ${metric === 'fork' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            onClick={() => setMetric('fork')}
          >
            Forks
          </button>
        </div>
      </CardHeader>

      <CardContent className="flex-1 overflow-x-hidden overflow-y-auto">
        {isLoading ? (
          <div className="h-64 flex flex-col items-center justify-center space-y-3">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-900"></div>
            <div className="text-sm text-slate-500 font-medium">데이터 분석 중...</div>
          </div>
        ) : isError ? (
          <div className="h-64 flex items-center justify-center text-rose-500 font-medium">
            데이터 로드 실패
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 py-4 overflow-x-hidden">
            {/* 1. Count Chart */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-500 px-2 flex items-center gap-2">
                <div className="w-1.5 h-4 rounded-full" style={{ backgroundColor: themeColor }}></div>
                {labelPrefix} Count Trend
              </h3>
              <div className="h-[280px] w-full bg-white/50 rounded-xl border border-slate-50 p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} syncId="repoTrend">
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="record_time" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 11, fill: '#94a3b8' }} 
                      dy={10} 
                      tickFormatter={(_val, index) => {
                        // Use the mapped 'time' from data if available, otherwise fallback
                        return (data || [])[index]?.time || '';
                      }}
                    />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip
                      labelFormatter={(_, payload) => {
                        return payload && payload[0] ? payload[0].payload.full_time : '';
                      }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                    />
                    <Line
                      type="monotone"
                      dataKey={countKey}
                      name={labelPrefix}
                      stroke={themeColor}
                      strokeWidth={3}
                      dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                      activeDot={{ r: 6, strokeWidth: 0, fill: themeColor }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. Rank Chart */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-500 px-2 flex items-center gap-2">
                <div className="w-1.5 h-4 rounded-full bg-rose-500"></div>
                {labelPrefix} Ranking Trend
              </h3>
              <div className="h-[280px] w-full bg-white/50 rounded-xl border border-slate-50 p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data} margin={{ top: 20, right: 10, left: -20, bottom: 0 }} syncId="repoTrend">
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="record_time" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 11, fill: '#94a3b8' }} 
                      dy={10} 
                      tickFormatter={(_val, index) => {
                        return (data || [])[index]?.time || '';
                      }}
                    />
                    <YAxis
                      reversed
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                      domain={[1, 21]}
                      ticks={[1, 5, 10, 15, 20]}
                      tickFormatter={(val) => val > 20 ? '20+' : val}
                    />
                    <Tooltip
                      labelFormatter={(_, payload) => {
                        return payload && payload[0] ? payload[0].payload.full_time : '';
                      }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                      formatter={(value: number | undefined) => {
                        // value is display_rank, but we want to show '20+' if it's 21
                        return value !== undefined && value > 20 ? '20+' : value;
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey={rankKey}
                      name="Ranking"
                      stroke="#ef4444"
                      strokeWidth={3}
                      dot={<CustomDot filter={metric} />}
                      activeDot={{ r: 6, strokeWidth: 0, fill: '#ef4444' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </div>
  );
};