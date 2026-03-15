import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import type { ProcessedRepoTrend, RepoMetrics } from '../types/github';
import { supabase } from '../lib/supabase';

/**
 * UI에서 선택한 로컬 시간을 UTC 문자열로 변환하여 RPC 파라미터로 사용
 * 예: '2026-03-06 13:00:00' (KST) -> '2026-03-06 04:00:00' (UTC)
 */
const fetchTrendData = async (targetHourLocal: string): Promise<ProcessedRepoTrend[]> => {
  const localDate = new Date(targetHourLocal.replace(' ', 'T'));
  if (isNaN(localDate.getTime())) throw new Error('Invalid date selected');

  const targetHourUTC = localDate.toISOString().replace('T', ' ').split('.')[0];

  const { data, error } = await supabase.rpc('get_top20_with_history_clean', {
    target_hour: targetHourUTC
  });

  if (error) throw new Error(error.message);

  const metrics: RepoMetrics[] = data || [];

  return metrics.map(metric => ({
    repo_id: metric.repo_id,
    repo_name: metric.repo_name,
    stars_count: metric.curr_stars,
    forks_count: metric.curr_forks,
    rank: metric.curr_rank,
    rankChange: metric.is_new ? null : metric.star_trend,
    forkRankChange: metric.is_new ? null : metric.fork_trend,
    history: metric.history_times.map((timeStr, i) => {
      const utcDate = new Date(timeStr.replace(' ', 'T') + 'Z');
      const localTimeStr = utcDate.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });

      return {
        time: localTimeStr,
        stars_count: metric.history_stars[i],
        forks_count: metric.history_forks ? metric.history_forks[i] : 0
      };
    })
  }));
};

const formatDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export function useTrendData() {
  const [searchParams, setSearchParams] = useSearchParams();

  // 1. DB에서 가용 날짜 및 시간 목록 가져오기 (UTC 기준)
  const { data: availability, isLoading: isLoadingAvailability } = useQuery({
    queryKey: ['availability'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_available_dates_and_hours');
      if (error) throw new Error(error.message);
      return data as { available_date: string; available_hours: number[] }[];
    },
    staleTime: 10 * 60 * 1000,
  });

  // 2. 서버의 UTC 데이터를 사용자의 '로컬 가용성 맵'으로 변환
  // map key: 'YYYY-MM-DD' (Local), value: Set of local hours [0...23]
  const localAvailabilityMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    if (!availability) return map;

    availability.forEach(item => {
      const utcDatePart = item.available_date; // '2026-03-06'
      item.available_hours.forEach(utcHour => {
        // UTC 시각 객체 생성
        const d = new Date(`${utcDatePart}T${String(utcHour).padStart(2, '0')}:00:00Z`);

        // 사용자의 로컬 날짜와 시간 추출
        const localDate = formatDate(d);
        const localHour = String(d.getHours()).padStart(2, '0');

        if (!map.has(localDate)) map.set(localDate, new Set());
        map.get(localDate)?.add(localHour);
      });
    });
    return map;
  }, [availability]);

  // UI용 전체 범위 생성 (최근 7일 고정, 과거 -> 현재 순)
  const availableDates = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return formatDate(d);
    });
  }, []);

  const availableHours = useMemo(() =>
    Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')),
    []
  );

  // 3. 현재 선택된 '로컬' 날짜와 시간 결정
  const datesWithData = useMemo(() =>
    availableDates.filter(d => localAvailabilityMap.has(d)),
    [availableDates, localAvailabilityMap]);

  const selectedDate = useMemo(() => {
    const fromUrl = searchParams.get('date');
    if (fromUrl && availableDates.includes(fromUrl)) return fromUrl;
    // 최신 날짜(마지막 요소)를 기본값으로
    return datesWithData[datesWithData.length - 1] || availableDates[availableDates.length - 1];
  }, [searchParams, availableDates, datesWithData]);

  const selectedHour = useMemo(() => {
    const fromUrl = searchParams.get('hour');
    if (fromUrl && availableHours.includes(fromUrl)) return fromUrl;

    // 해당 날짜에 데이터가 있는 가장 늦은 로컬 시간
    const hoursForDate = localAvailabilityMap.get(selectedDate);
    if (hoursForDate && hoursForDate.size > 0) {
      return Array.from(hoursForDate).sort((a, b) => b.localeCompare(a))[0];
    }
    return '00';
  }, [searchParams, availableHours, selectedDate, localAvailabilityMap]);

  // 가용성 체크 (로컬 맵 기준)
  const isCurrentSelectionAvailable = useMemo(() => {
    return localAvailabilityMap.get(selectedDate)?.has(selectedHour) ?? false;
  }, [selectedDate, selectedHour, localAvailabilityMap]);

  // 4. 데이터 페칭 (로컬 시각을 UTC로 변환하여 요청)
  const targetHourStr = `${selectedDate} ${selectedHour}:00:00`;

  const { data: trendData = [], isPending, isFetching, error } = useQuery<ProcessedRepoTrend[]>({
    queryKey: ['trendData', targetHourStr],
    queryFn: () => {
      if (!isCurrentSelectionAvailable) return Promise.resolve([]);
      // fetchTrendData 내부에서 targetHourStr(Local)을 UTC로 변환함
      return fetchTrendData(targetHourStr);
    },
    placeholderData: keepPreviousData,
    enabled: !!selectedDate && !!selectedHour && !isLoadingAvailability,
  });

  const setSelectedDate = (date: string) => {
    setSearchParams(prev => {
      prev.set('date', date);
      // 날짜 변경 시 해당 로컬 날짜의 가용 시간 중 가장 늦은 시간으로 자동 설정
      const hours = localAvailabilityMap.get(date);
      if (hours && hours.size > 0) {
        prev.set('hour', Array.from(hours).sort((a, b) => b.localeCompare(a))[0]);
      }
      return prev;
    }, { preventScrollReset: true });
  };

  const setSelectedHour = (hour: string) => {
    setSearchParams(prev => {
      prev.set('hour', hour);
      return prev;
    }, { preventScrollReset: true });
  };

  const urlRepo = searchParams.get('repo');
  const selectedRepoId = urlRepo ? parseInt(urlRepo, 10) : null;

  const setSelectedRepoId = (repoId: number | null) => {
    setSearchParams(prev => {
      if (repoId === null) prev.delete('repo');
      else prev.set('repo', String(repoId));
      return prev;
    }, { preventScrollReset: true });
  };

  return {
    availableDates,
    datesWithData, // 로컬 기준 데이터 있는 날짜들
    selectedDate,
    setSelectedDate,
    availableHours,
    availableHoursInSelectedDate: Array.from(localAvailabilityMap.get(selectedDate) || []), // 로컬 기준 데이터 있는 시간들
    selectedHour,
    setSelectedHour,
    selectedRepoId,
    setSelectedRepoId,
    trendData: isCurrentSelectionAvailable ? trendData : [],
    isLoading: isPending || isLoadingAvailability,
    isFetching: isFetching && isCurrentSelectionAvailable,
    isDataAvailable: isCurrentSelectionAvailable,
    error,
  };
}