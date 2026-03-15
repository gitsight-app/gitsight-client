import { useState, useEffect, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts/core';
import { GeoComponent, TooltipComponent, VisualMapComponent } from 'echarts/components';
import { MapChart } from 'echarts/charts';
import { CanvasRenderer } from 'echarts/renderers';
import { format, addMonths, subMonths, parseISO, isSameMonth } from 'date-fns';
import { ChevronLeft, ChevronRight, Star, GitFork, GitPullRequest, CircleDot, GitCommitHorizontal } from 'lucide-react';

import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

echarts.use([
  GeoComponent, TooltipComponent, VisualMapComponent, MapChart, CanvasRenderer,
]);

type EventType = 'total_stars' | 'total_forks' | 'total_prs' | 'total_issues' | 'total_pushes';

interface CountryStat {
  country_code: string;
  contribution_month: string;
  total_stars: number;
  total_forks: number;
  total_prs: number;
  total_issues: number;
  total_pushes: number;
}

interface RepoActivityMapProps {
  repoId: string;
}

const eventTypes: { id: EventType; label: string; icon: React.ElementType, color: string }[] = [
  { id: 'total_stars', label: 'Stars', icon: Star, color: '#facc15' }, // yellow-400
  { id: 'total_forks', label: 'Forks', icon: GitFork, color: '#3b82f6' }, // blue-500
  { id: 'total_prs', label: 'PRs', icon: GitPullRequest, color: '#8b5cf6' }, // violet-500
  { id: 'total_issues', label: 'Issues', icon: CircleDot, color: '#ef4444' }, // red-500
  { id: 'total_pushes', label: 'Pushes', icon: GitCommitHorizontal, color: '#22c55e' }, // green-500
];



const ISO3_TO_ECHARTS_NAME: Record<string, string> = {
  AFG: 'Afghanistan', AGO: 'Angola', ALB: 'Albania', ARE: 'United Arab Emirates',
  ARG: 'Argentina', ARM: 'Armenia', AUS: 'Australia', AUT: 'Austria',
  AZE: 'Azerbaijan', BEL: 'Belgium', BEN: 'Benin', BFA: 'Burkina Faso',
  BGD: 'Bangladesh', BGR: 'Bulgaria', BIH: 'Bosnia and Herzegovina', BLR: 'Belarus',
  BLZ: 'Belize', BOL: 'Bolivia', BRA: 'Brazil', BRN: 'Brunei',
  BTN: 'Bhutan', BWA: 'Botswana', CAN: 'Canada', CHE: 'Switzerland',
  CHL: 'Chile', CHN: 'China', CIV: 'Côte d\'Ivoire', CMR: 'Cameroon',
  COD: 'Dem. Rep. Congo', COG: 'Congo', COL: 'Colombia', CRI: 'Costa Rica',
  CUB: 'Cuba', CYP: 'Cyprus', CZE: 'Czech Rep.', DEU: 'Germany',
  DNK: 'Denmark', DOM: 'Dominican Rep.', DZA: 'Algeria', ECU: 'Ecuador',
  EGY: 'Egypt', ESP: 'Spain', EST: 'Estonia', ETH: 'Ethiopia',
  FIN: 'Finland', FRA: 'France', GAB: 'Gabon', GBR: 'United Kingdom',
  GEO: 'Georgia', GHA: 'Ghana', GIN: 'Guinea', GRC: 'Greece',
  GTM: 'Guatemala', HKG: 'Hong Kong', HND: 'Honduras', HRV: 'Croatia',
  HUN: 'Hungary', IDN: 'Indonesia', IND: 'India', IRL: 'Ireland',
  IRN: 'Iran', IRQ: 'Iraq', ISL: 'Iceland', ISR: 'Israel',
  ITA: 'Italy', JAM: 'Jamaica', JOR: 'Jordan', JPN: 'Japan',
  KAZ: 'Kazakhstan', KEN: 'Kenya', KGZ: 'Kyrgyzstan', KHM: 'Cambodia',
  KOR: 'Korea', KWT: 'Kuwait', LAO: 'Lao PDR', LBN: 'Lebanon',
  LBR: 'Liberia', LBY: 'Libya', LKA: 'Sri Lanka', LTU: 'Lithuania',
  LUX: 'Luxembourg', LVA: 'Latvia', MAR: 'Morocco', MDA: 'Moldova',
  MDG: 'Madagascar', MEX: 'Mexico', MKD: 'Macedonia', MLI: 'Mali',
  MMR: 'Myanmar', MNE: 'Montenegro', MNG: 'Mongolia', MOZ: 'Mozambique',
  MRT: 'Mauritania', MWI: 'Malawi', MYS: 'Malaysia', NAM: 'Namibia',
  NER: 'Niger', NGA: 'Nigeria', NIC: 'Nicaragua', NLD: 'Netherlands',
  NOR: 'Norway', NPL: 'Nepal', NZL: 'New Zealand', OMN: 'Oman',
  PAK: 'Pakistan', PAN: 'Panama', PER: 'Peru', PHL: 'Philippines',
  POL: 'Poland', PRI: 'Puerto Rico', PRK: 'Dem. Rep. Korea', PRT: 'Portugal',
  PRY: 'Paraguay', QAT: 'Qatar', ROU: 'Romania', RUS: 'Russian Federation',
  RWA: 'Rwanda', SAU: 'Saudi Arabia', SDN: 'Sudan', SEN: 'Senegal',
  SGP: 'Singapore', SLV: 'El Salvador', SRB: 'Serbia', SUR: 'Suriname',
  SVK: 'Slovakia', SVN: 'Slovenia', SWE: 'Sweden', SWZ: 'Swaziland',
  SYR: 'Syria', TCD: 'Chad', TGO: 'Togo', THA: 'Thailand',
  TJK: 'Tajikistan', TKM: 'Turkmenistan', TUN: 'Tunisia', TUR: 'Turkey',
  TWN: 'Taiwan', TZA: 'Tanzania', UGA: 'Uganda', UKR: 'Ukraine',
  URY: 'Uruguay', USA: 'United States of America', UZB: 'Uzbekistan', VEN: 'Venezuela',
  VNM: 'Vietnam', YEM: 'Yemen', ZAF: 'South Africa', ZMB: 'Zambia',
  ZWE: 'Zimbabwe',
};


export const RepoActivityMap = ({ repoId }: RepoActivityMapProps) => {
  const [data, setData] = useState<CountryStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMapRegistered, setIsMapRegistered] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [availableMonths, setAvailableMonths] = useState<Date[]>([]);
  const [tooltip, setTooltip] = useState<{ content: string; x: number; y: number } | null>(null);
  const [enabledEvents, setEnabledEvents] = useState<Record<EventType, boolean>>({
    total_stars: true, total_forks: true, total_prs: true, total_issues: true, total_pushes: true,
  });

  useEffect(() => {
    const loadMap = async () => {
      try {
        const response = await fetch('https://cdn.jsdelivr.net/npm/echarts@4.9.0/map/json/world.json');
        const geoJson = await response.json();
        echarts.registerMap('world', geoJson);
        setIsMapRegistered(true);
      } catch (error) {
        console.error("지도 데이터를 불러오는 데 실패했습니다:", error);
      }
    };
    loadMap();
  }, []);

  useEffect(() => {
    const fetchCountryStats = async () => {
      if (!repoId) return;
      setLoading(true);
      const { data: stats, error } = await supabase.rpc('get_repo_monthly_country_stats', { p_repo_id: parseInt(repoId, 10) });
      if (error) {
        console.error('Error fetching country stats:', error);
        setData([]);
        setAvailableMonths([]);
        setCurrentMonth(new Date());
      } else {
        setData(stats || []);
        const months = Array.from(new Set(stats?.map((s: CountryStat) => s.contribution_month)))
          .sort()
          .map(m => parseISO(m as string));
        setAvailableMonths(months);
        if (months.length > 0) {
          setCurrentMonth(months[months.length - 1]);
        } else {
          setCurrentMonth(new Date());
        }
      }
      setLoading(false);
    };
    fetchCountryStats();
  }, [repoId]);

  const handleToggleEvent = (eventId: EventType) => {
    setEnabledEvents((prev) => ({ ...prev, [eventId]: !prev[eventId] }));
  };

  const { chartData, rankedData, maxTotal } = useMemo(() => {
    if (!isMapRegistered) return { chartData: [], rankedData: [], maxTotal: 1 };
    const monthStr = format(currentMonth, 'yyyy-MM');
    const filteredData = data.filter((d) => d.contribution_month.startsWith(monthStr));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const aggregated: Record<string, any> = {};

    for (const item of filteredData) {
      const key = item.country_code || 'Unknown'; // Key directly by 3-letter code or 'unknown'
      if (!aggregated[key]) {
        aggregated[key] = { country_code: key, total_stars: 0, total_forks: 0, total_prs: 0, total_issues: 0, total_pushes: 0 };
      }
      eventTypes.forEach(e => {
        if (item[e.id]) aggregated[key][e.id] += item[e.id];
      });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const processedData: any[] = [];
    const rankedList: { name: string; value: number; percentage: number; stats: Partial<Record<EventType, number>>; }[] = [];
    let grandTotal = 0;
    let currentMax = 0; // For visualMap in choropleth, max is for value directly

    // Calculate grandTotal first
    for (const key in aggregated) {
      const item = aggregated[key];
      let total = 0;
      for (const event of eventTypes) {
        if (enabledEvents[event.id]) total += item[event.id] || 0;
      }
      grandTotal += total;
    }

    for (const key in aggregated) {
      const item = aggregated[key];
      let total = 0;
      const stats: Partial<Record<EventType, number>> = {};
      for (const event of eventTypes) {
        if (enabledEvents[event.id]) {
          const value = item[event.id] || 0;
          total += value;
          stats[event.id] = value;
        }
      }

      const countryDisplayName = ISO3_TO_ECHARTS_NAME[item.country_code as string] || item.country_code;

      if (total > 0 && countryDisplayName && countryDisplayName !== 'Unknown') {
        processedData.push({ name: countryDisplayName, value: total, ...stats });
        if (total > currentMax) currentMax = total;
      }

      if (total > 0) { // Only add to ranked list if there's contribution
        const existingRankedItem = rankedList.find(i => i.name === countryDisplayName);
        if (existingRankedItem) {
          existingRankedItem.value += total;
          eventTypes.forEach(e => {
            if (stats[e.id]) existingRankedItem.stats[e.id] = (existingRankedItem.stats[e.id] || 0) + stats[e.id]!;
          });
        } else {
          rankedList.push({ name: countryDisplayName, value: total, percentage: 0, stats });
        }
      }
    }

    // Handle "Unknown" explicitly
    const unknownAggregated = aggregated['unknown'];
    if (unknownAggregated) {
      let totalUnknown = 0;
      const unknownStats: Partial<Record<EventType, number>> = {};
      eventTypes.forEach(e => {
        if (enabledEvents[e.id]) {
          const value = unknownAggregated[e.id] || 0;
          totalUnknown += value;
          unknownStats[e.id] = value;
        }
      });

      if (totalUnknown > 0) {
        const unknownItemInRanked = rankedList.find(i => i.name === 'Unknown');
        if (unknownItemInRanked) {
          unknownItemInRanked.value += totalUnknown;
          eventTypes.forEach(e => {
            if (unknownStats[e.id]) unknownItemInRanked.stats[e.id] = (unknownItemInRanked.stats[e.id] || 0) + unknownStats[e.id]!;
          });
        } else {
          rankedList.push({ name: 'Unknown', value: totalUnknown, percentage: 0, stats: unknownStats });
        }
      }
    }


    if (grandTotal > 0) {
      rankedList.forEach(item => item.percentage = (item.value / grandTotal) * 100);
    }
    rankedList.sort((a, b) => b.value - a.value);

    return { chartData: processedData, rankedData: rankedList, maxTotal: Math.max(currentMax, 1) };
  }, [data, currentMonth, enabledEvents, isMapRegistered]);

  const getOption = () => ({
    tooltip: {
      trigger: 'item',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      formatter: (params: any) => {
        if (params.seriesType === 'map' && params.data) { // Changed to map series
          const { name, value, data } = params; // value is the total count for the map
          let tooltipHtml = `<strong class="text-base">${name}</strong><br/>Total: ${value.toLocaleString()}<br/><hr class="my-1"/>`;
          eventTypes.filter(e => enabledEvents[e.id] && data[e.id] > 0).forEach(e => {
            const statValue = data[e.id] || 0;
            tooltipHtml += `<span style="display:inline-block;margin-right:5px;border-radius:10px;width:10px;height:10px;background-color:${e.color};"></span>${e.label}: ${statValue.toLocaleString()}<br/>`;
          });
          return tooltipHtml;
        }
        return params.name;
      },
    },
    visualMap: {
      left: 'left',
      min: 0,
      max: maxTotal,
      inRange: {
        color: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'] // GitHub "grass" colors
      },
      calculable: true,
      show: true,
      textStyle: {
        color: '#333'
      }
    },
    series: [{
      name: 'Contributions',
      type: 'map', // Changed to map series
      map: 'world', // Explicitly setting map to 'world'
      roam: true, // Allow roaming on the map
      data: chartData,
      label: { show: false },
      itemStyle: { // Apply default itemStyle, visualMap will override color
        borderColor: '#BDBDBD',
        borderWidth: 0.5,
        emphasis: {
          areaColor: '#ffc107', // Highlight on hover
          borderWidth: 1,
          borderColor: '#333'
        }
      }
    }],
  });

  const canGoPrevMonth = useMemo(() => {
    const prevMonth = subMonths(currentMonth, 1);
    return availableMonths.some(month => isSameMonth(month, prevMonth));
  }, [currentMonth, availableMonths]);

  const canGoNextMonth = useMemo(() => {
    const nextMonth = addMonths(currentMonth, 1);
    return availableMonths.some(month => isSameMonth(month, nextMonth));
  }, [currentMonth, availableMonths]);


  return (
    <>
      {tooltip && (
        <div
          className="bg-slate-800 text-white text-xs rounded py-1 px-2 shadow-lg"
          style={{ position: 'fixed', top: tooltip.y + 10, left: tooltip.x + 10, pointerEvents: 'none', zIndex: 1000 }}
          dangerouslySetInnerHTML={{ __html: tooltip.content }}
        />
      )}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <CardTitle className="text-xl font-bold text-slate-800">월별 국가별 기여도</CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} disabled={!canGoPrevMonth}><ChevronLeft className="h-4 w-4" /></Button>
              <span className="font-semibold text-slate-700 w-32 text-center">{format(currentMonth, 'yyyy년 MM월')}</span>
              <Button variant="outline" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} disabled={!canGoNextMonth}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            {eventTypes.map(event => (
              <Button key={event.id} variant={enabledEvents[event.id] ? 'secondary' : 'outline'} size="sm" onClick={() => handleToggleEvent(event.id)} className="flex items-center gap-2">
                <event.icon className="h-4 w-4" style={{ color: enabledEvents[event.id] ? event.color : 'currentColor' }} />
                {event.label}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="relative h-[600px]">
          {loading || !isMapRegistered ? (<Skeleton className="h-full w-full" />) : (
            <div className="w-full h-full flex flex-col md:flex-row gap-4">
              <div className="flex-grow h-[400px] md:h-full">
                <ReactECharts echarts={echarts} option={getOption()} style={{ height: '100%', width: '100%' }} notMerge={true} lazyUpdate={true} />
              </div>
              <Card className="w-full md:w-80 flex-shrink-0 shadow-md">
                <CardHeader><CardTitle className="text-md">Contributions by Country</CardTitle></CardHeader>
                <CardContent className="space-y-3 overflow-y-auto max-h-[480px] pr-2">
                  {rankedData.length > 0 ? (
                    rankedData.map((item, index) => (
                      <div key={index} className="text-sm">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-medium text-slate-700 truncate">{index + 1}. {item.name}</span>
                          <span className="font-bold text-slate-800">{Math.round(item.percentage)}%</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-3 flex overflow-hidden">
                          {eventTypes.filter(e => item.stats[e.id] && item.stats[e.id]! > 0).map(e => (
                            <div
                              key={e.id}
                              className="h-full"
                              style={{
                                width: `${(item.stats[e.id]! / item.value) * 100}%`,
                                backgroundColor: e.color,
                              }}
                              onMouseMove={(ev) => setTooltip({ content: `${e.label}: ${item.stats[e.id]!.toLocaleString()}`, x: ev.clientX, y: ev.clientY })}
                              onMouseLeave={() => setTooltip(null)}
                            />
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-slate-500 pt-10">No contribution data for this month.</div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
};
