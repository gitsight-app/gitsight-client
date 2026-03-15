import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTrendData } from '../../hooks/useTrendData';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Flame, TrendingUp, Clock, ChevronUp, ChevronDown, Minus, Calendar, ExternalLink, GitFork, Star, Sunrise, Sun, Moon } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

export const TimeTrendDashboard = () => {
  const navigate = useNavigate();
  const {
    availableDates, datesWithData, selectedDate, setSelectedDate,
    availableHours, availableHoursInSelectedDate, selectedHour, setSelectedHour,
    selectedRepoId, setSelectedRepoId,
    trendData, isLoading, isFetching
  } = useTrendData();

  const selectedRepo = useMemo(() => {
    if (!selectedRepoId) return null;
    return trendData.find(r => r.repo_id === selectedRepoId) || null;
  }, [selectedRepoId, trendData]);

  const selectedRef = useRef<HTMLDivElement>(null);

  const topRepos = trendData.slice(0, 3);
  const listRepos = trendData.slice(3);

  const renderRankChange = (change: number | null) => {
    if (change === null) return <Badge variant="outline" className="text-slate-500 text-[10px] px-1 h-5">New</Badge>;
    if (change > 0) return <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 flex items-center gap-0.5 text-[10px] px-1 h-5"><ChevronUp className="w-3 h-3" /> {change}</Badge>;
    if (change < 0) return <Badge variant="secondary" className="bg-rose-50 text-rose-700 flex items-center gap-0.5 text-[10px] px-1 h-5"><ChevronDown className="w-3 h-3" /> {Math.abs(change)}</Badge>;
    return <Badge variant="secondary" className="bg-slate-50 text-slate-500 flex items-center gap-0.5 text-[10px] px-1 h-5"><Minus className="w-3 h-3" /> -</Badge>;
  };

  // derived state for time tabs
  const initialTimeTab = useMemo(() => {
    if (!selectedHour) return 'afternoon';
    const h = parseInt(selectedHour, 10);
    if (h >= 0 && h < 8) return 'morning';
    if (h >= 8 && h < 16) return 'afternoon';
    return 'night';
  }, [selectedHour]);

  const [activeTimeTab, setActiveTimeTab] = useState<'morning' | 'afternoon' | 'night'>(initialTimeTab);

  // Sync tab if selectedHour changes externally (like URL)
  useEffect(() => {
    setActiveTimeTab(initialTimeTab);
  }, [initialTimeTab]);

  const renderTimeGroup = (hours: string[]) => {
    if (hours.length === 0) return (
      <div className="text-sm text-slate-400 py-2">선택 가능한 시간이 없습니다.</div>
    );
    return (
      <div className="flex flex-wrap gap-2 w-full mt-3">
        {hours.map(hour => {
          const hasData = availableHoursInSelectedDate.includes(hour);
          return (
            <Button
              key={hour}
              variant={selectedHour === hour ? 'default' : 'outline'}
              size="sm"
              className={`transition-all relative overflow-visible ${selectedHour === hour ? 'shadow-md' : 'hover:bg-slate-100'} ${!hasData ? 'opacity-60 grayscale-[0.5]' : ''}`}
              onClick={() => setSelectedHour(hour)}
            >
              {hour}:00
              {hasData && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-indigo-500 rounded-full border-2 border-white z-10"></span>
              )}
            </Button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Date & Time Controller - Sticky on larger screens */}
      <div className="relative md:sticky md:top-0 z-30 pt-2 pb-4 bg-slate-50/80 md:backdrop-blur-md -mx-2 px-2 transition-all">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Date Selector */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white/70 backdrop-blur-sm">
            <CardContent className="p-4 flex flex-col sm:flex-row items-center gap-4">
              <div className="flex items-center gap-2 text-slate-700 font-medium whitespace-nowrap">
                <Calendar className="w-5 h-5 text-indigo-500" />
              </div>
              <div className="flex flex-wrap gap-2 overflow-x-visible w-full">
                {availableDates.map(date => {
                  const hasData = datesWithData.includes(date);
                  return (
                    <Button
                      key={date}
                      variant={selectedDate === date ? 'default' : 'outline'}
                      size="sm"
                      className={`transition-all relative overflow-visible ${selectedDate === date ? 'shadow-md' : 'hover:bg-slate-100'} ${!hasData ? 'opacity-60 grayscale-[0.5]' : ''}`}
                      onClick={() => setSelectedDate(date)}
                    >
                      {date.slice(2)}
                      {hasData && (
                        <span className="absolute -top-1 -right-1 w-2 h-2 bg-indigo-500 rounded-full border-2 border-white z-10"></span>
                      )}
                    </Button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Time Selector */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white/70 backdrop-blur-sm">
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-slate-700 font-medium mb-3 sm:mb-0">
                  <Clock className="w-5 h-5 text-blue-500" />
                  <span>시간 선택</span>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-lg">
                  <button
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${activeTimeTab === 'morning' ? 'bg-white text-indigo-500 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    onClick={() => setActiveTimeTab('morning')}
                  >
                    <Sunrise className="w-3.5 h-3.5" /> 새벽 / 아침
                  </button>
                  <button
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${activeTimeTab === 'afternoon' ? 'bg-white text-orange-500 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    onClick={() => setActiveTimeTab('afternoon')}
                  >
                    <Sun className="w-3.5 h-3.5" /> 낮 / 오후
                  </button>
                  <button
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${activeTimeTab === 'night' ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    onClick={() => setActiveTimeTab('night')}
                  >
                    <Moon className="w-3.5 h-3.5" /> 저녁 / 밤
                  </button>
                </div>
              </div>

              <div className="min-h-[44px]">
                {activeTimeTab === 'morning' && renderTimeGroup(availableHours.filter(h => parseInt(h, 10) >= 0 && parseInt(h, 10) < 8))}
                {activeTimeTab === 'afternoon' && renderTimeGroup(availableHours.filter(h => parseInt(h, 10) >= 8 && parseInt(h, 10) < 16))}
                {activeTimeTab === 'night' && renderTimeGroup(availableHours.filter(h => parseInt(h, 10) >= 16 && parseInt(h, 10) < 24))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {isLoading ? (
        <div className="p-12 flex flex-col items-center justify-center text-slate-500 bg-white/50 backdrop-blur-sm rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm mt-8 min-h-[400px]">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-900 mb-4"></div>
          <p className="text-lg font-medium">데이터를 불러오는 중입니다...</p>
        </div>
      ) : trendData.length === 0 ? (
        <div className="p-12 text-center text-slate-500 bg-white/50 backdrop-blur-sm rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm mt-8 relative">
          {isFetching && (
            <div className="absolute inset-0 bg-white/50 z-10 flex items-center justify-center rounded-xl">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
            </div>
          )}
          <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-20" />
          <p className="text-lg font-medium">선택하신 날짜와 시간의 데이터가 없습니다.</p>
          <p className="text-sm mt-2 opacity-70">다른 날짜나 시간을 선택해 보세요.</p>
        </div>
      ) : (
        <div className={`grid grid-cols-1 xl:grid-cols-3 gap-8 mt-8 transition-opacity duration-300 relative ${isFetching ? 'opacity-50 pointer-events-none' : ''}`}>
          {isFetching && (
            <div className="absolute inset-0 z-50 flex items-start justify-center pt-32">
              <div className="bg-white p-3 rounded-full shadow-lg border border-slate-100 flex items-center gap-3">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-slate-900"></div>
                <span className="text-sm font-medium text-slate-700 pr-2">업데이트 중...</span>
              </div>
            </div>
          )}

          {/* Main Grid */}
          <div className="xl:col-span-2 space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Flame className="w-6 h-6 text-orange-500" />
                          <div className="flex flex-col">
                            <h2 className="text-2xl font-bold text-slate-800">Trending Repositories</h2>
                            <p className="text-sm text-slate-500">{selectedDate.slice(2)} {selectedHour}:00 기준 (최근 1시간 획득량)</p>
                          </div>            </div>

            {/* Top 3 Highlighted Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <AnimatePresence mode="popLayout">
                {topRepos.map((repo, idx) => (
                  <motion.div
                    key={repo.repo_id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3 }}
                    ref={selectedRepoId === repo.repo_id ? selectedRef : null}
                  >
                    <Card
                      className={`h-full cursor-pointer transition-all border-2 ${selectedRepoId === repo.repo_id ? 'border-blue-500 shadow-md ring-2 ring-blue-500/20' : 'border-transparent hover:border-slate-300'}`}
                      onClick={() => setSelectedRepoId(repo.repo_id)}
                    >
                      <CardHeader className="pb-2 relative overflow-hidden">
                        <div className={`absolute top-0 right-0 w-16 h-16 transform translate-x-8 -translate-y-8 rotate-45 ${idx === 0 ? 'bg-amber-400' : idx === 1 ? 'bg-slate-300' : 'bg-amber-700'}`}></div>
                        <div className="flex justify-between items-start">
                          <Badge className={`${idx === 0 ? 'bg-amber-500 text-white' : idx === 1 ? 'bg-slate-400 text-white' : 'bg-amber-800 text-white'} font-bold px-2 py-1`}>
                            #{repo.rank}
                          </Badge>
                          <div className="flex flex-col gap-1 items-end">
                            {renderRankChange(repo.rankChange)}
                          </div>
                        </div>
                        <CardTitle className="text-lg mt-3 truncate" title={repo.repo_name}>
                          {repo.repo_name}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-col gap-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Star className="w-5 h-5 text-yellow-500 fill-yellow-500/20" />
                              <span className="text-xl font-bold text-slate-900">+{repo.stars_count.toLocaleString()}</span>
                            </div>
                            <p className="text-[11px] font-medium text-slate-400">new stars</p>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <GitFork className="w-5 h-5 text-blue-500 fill-blue-500/10" />
                              <span className="text-xl font-bold text-slate-900">+{repo.forks_count.toLocaleString()}</span>
                            </div>
                            <p className="text-[11px] font-medium text-slate-400">new forks</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Remaining List */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="divide-y divide-slate-100">
                <AnimatePresence mode="popLayout">
                  {listRepos.map((repo) => (
                    <motion.div
                      key={repo.repo_id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                      ref={selectedRepoId === repo.repo_id ? selectedRef : null}
                      className={`p-4 flex items-center justify-between cursor-pointer transition-colors ${selectedRepoId === repo.repo_id ? 'bg-blue-50' : 'hover:bg-slate-50'}`}
                      onClick={() => setSelectedRepoId(repo.repo_id)}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-8 text-center font-bold text-slate-400">#{repo.rank}</div>
                        <div className="font-semibold text-slate-800 truncate max-w-[200px] sm:max-w-[250px]" title={repo.repo_name}>
                          {repo.repo_name}
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="flex flex-col gap-1 items-end w-24">
                          <div className="flex items-center gap-1.5 text-amber-500 font-bold text-sm">
                            <Star className="w-3.5 h-3.5 fill-yellow-500/10" />
                            +{repo.stars_count.toLocaleString()}
                          </div>
                          <div className="flex items-center gap-1.5 text-blue-600 font-bold text-xs opacity-90">
                            <GitFork className="w-3.5 h-3.5 fill-blue-500/10" />
                            +{repo.forks_count.toLocaleString()}
                          </div>
                        </div>
                        <div className="w-14 flex items-center justify-end">
                          {renderRankChange(repo.rankChange)}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Side Chart Panel */}
          <div className="xl:col-span-1">
            <div className="relative xl:sticky xl:top-40 space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Star className="w-6 h-6 text-yellow-500" />
                <div className="flex flex-col">
                  <h2 className="text-2xl font-bold text-slate-800">Hourly Growth</h2>
                  <p className="text-sm text-slate-500">시간대별 유입량 추이</p>
                </div>
              </div>

              <Card className="border-slate-200 shadow-sm h-[400px]">
                {selectedRepo ? (
                  <>
                    <CardHeader className="pb-0 flex flex-row items-start justify-between">
                      <div className="w-[80%]">
                        <CardTitle className="text-lg truncate" title={selectedRepo.repo_name}>{selectedRepo.repo_name}</CardTitle>
                        <p className="text-xs text-slate-500 mt-1">시간당 획득한 Stars & Forks</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0 h-8"
                        onClick={() => {
                          if (selectedRepoId) {
                            navigate(`/repositories/${selectedRepoId}`);
                          }
                        }}
                      >
                        상세 <ExternalLink className="w-3 h-3 ml-1" />
                      </Button>
                    </CardHeader>
                    <CardContent className="pt-6 h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                        <LineChart data={selectedRepo.history} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis
                            dataKey="time"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: '#64748b' }}
                            dy={10}
                          />
                          <YAxis
                            yAxisId="left"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: '#64748b' }}
                          />
                          <YAxis
                            yAxisId="right"
                            orientation="right"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: '#64748b' }}
                          />
                          <Tooltip
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            itemStyle={{ color: '#0f172a', fontWeight: 'bold' }}
                            labelStyle={{ color: '#64748b', marginBottom: '4px' }}
                          />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="stars_count"
                            name="New Stars"
                            stroke="#eab308"
                            strokeWidth={2}
                            dot={{ r: 3, strokeWidth: 1.5, fill: '#fff' }}
                            activeDot={{ r: 5, strokeWidth: 0, fill: '#eab308' }}
                            animationDuration={500}
                          />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="forks_count"
                            name="New Forks"
                            stroke="#3b82f6"
                            strokeWidth={2}
                            dot={{ r: 3, strokeWidth: 1.5, fill: '#fff' }}
                            activeDot={{ r: 5, strokeWidth: 0, fill: '#3b82f6' }}
                            animationDuration={500}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                    <Star className="w-12 h-12 mb-4 opacity-20 text-yellow-500" />
                    <p>레포지토리를 선택하면<br />상세 트렌드 그래프가 표시됩니다.</p>
                  </div>
                )}
              </Card>
            </div>
          </div>

        </div>
      )}
    </div>
  );
};