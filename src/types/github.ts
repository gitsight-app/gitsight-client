export interface Repository {
  id: string;
  owner: string;
  name: string;
  description: string;
  stars: number;
  forks: number;
  language: string;
  url: string;
  ownerAvatar: string;
  trendIncrease?: number;
}

export interface RepoHistoryDataPoint {
  date: string;
  stars: number;
  commits: number;
  prs: number;
}

export interface RawRepoHistory {
  repo_id: number;
  start: string;
  end: string;
  watch_count: number;
  repo_name: string;
}

export interface RepoMetrics {
  repo_id: number;
  repo_name: string;
  curr_rank: number;
  curr_stars: number;
  curr_forks: number;
  is_new: boolean;
  star_trend: number;
  fork_trend: number;
  history_stars: number[];
  history_forks: number[];
  history_times: string[];
}

export interface ProcessedRepoTrend {
  repo_id: number;
  repo_name: string;
  stars_count: number; // 획득한 스타 수 (증분)
  forks_count: number; // 획득한 포크 수 (증분)
  rank: number;
  rankChange: number | null;
  forkRankChange: number | null;
  history: { time: string; stars_count: number; forks_count: number }[]; // 히스토리 (누적)
}

export interface GithubRepoDetail {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  watchers_count: number;
  language: string | null;
  forks_count: number;
  open_issues_count: number;
  subscribers_count: number; // Watchers in GitHub UI
  network_count: number; // Forks in GitHub UI
  created_at: string;
  updated_at: string;
  owner: {
    login: string;
    avatar_url: string;
    html_url: string;
  };
  license: {
    name: string;
    spdx_id: string;
  } | null;
}