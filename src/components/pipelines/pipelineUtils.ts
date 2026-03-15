import { type Node, type Edge } from '@xyflow/react';
import type { CSSProperties } from 'react';
import type { PipelineNodeData } from './PipelineNode';

// Define layer styles based on Mermaid diagram
const layerStyles: Record<string, CSSProperties> = {
  api: { backgroundColor: '#e1f5fe', borderColor: '#01579b' },
  raw: { backgroundColor: '#bcaaa4', borderColor: '#5d4037', fontStyle: 'italic' },
  bronze_t: { backgroundColor: '#d7ccc8', borderColor: '#5d4037' },
  silver_t: { backgroundColor: '#e0e0e0', borderColor: '#424242' },
  silver_v: { backgroundColor: '#f5f5f5', borderColor: '#9e9e9e', borderStyle: 'dashed' },
  gold_t: { backgroundColor: '#fff9c4', borderColor: '#fbc02d', borderWidth: 2 },
  oltp: { backgroundColor: '#cfd8dc', borderColor: '#37474f', borderStyle: 'dashed', borderWidth: 2 },
  process: { backgroundColor: '#fff3e0', borderColor: '#ef6c00', color: '#e65100', fontWeight: 'bold' },
};

// Function to create a styled node
const createStyledNode = (id: string, label: string, layer: string, position: { x: number; y: number }, data?: Partial<PipelineNodeData>): Node<PipelineNodeData> => ({
  id,
  type: 'pipelineNode',
  position,
  data: {
    label,
    layer,
    ...data,
  },
  style: {
    ...layerStyles[layer],
  },
});

const now = new Date();

const silverEventSchema = [
  { column: 'event_id', type: 'string' },
  { column: 'repo_id', type: 'long' },
  { column: 'actor_id', type: 'long' },
  { column: 'event_type', type: 'string' },
  { column: 'action', type: 'string' },
  { column: 'created_at', type: 'string' },
  { column: 'ingested_at', type: 'timestamp' }
];

// Data from pipeline_metrics_daily.json
const pipelineMetrics: Record<string, number> = {
  "gharchive_events": 3395925,
  "actor_meta": 769929,
  "repo_meta": 769929,
  "actor_master": 135598,
  "repo_master": 176186,
  "watch_events": 16265,
  "pr_events": 36466,
  "issues_events": 20638,
  "push_events": 434092,
  "fork_events": 3242,
  "repo_hourly_metrics": 14060,
  "repo_daily_metrics": 141074,
  "actor_detail_raw": 994136,
  "actor_detail_scd": 135425,
  "repo_contribution_metrics_daily": 0, // This is not in the json, so it's set to 0
};


// New initialNodes based on the detailed Mermaid graph
export const initialNodes: Node<PipelineNodeData>[] = [
  // Inputs
  createStyledNode('gh-archive-api', 'GHArchive API', 'api', { x: 0, y: 140 }, {
    description: 'GitHub 이벤트 데이터를 시간 단위로 제공하는 API입니다.',
    schema: [{ column: 'https://www.gharchive.org/', type: 'string' }]
  }),
  createStyledNode('github-open-api', 'GitHub OPEN API', 'api', { x: 0, y: 840 }, {
    description: 'GitHub의 공식 API로, 사용자 상세 정보 등을 가져옵니다.',
    schema: [{ column: 'endpoint', type: 'string' }]
  }),

  // Bronze Layer
  createStyledNode('gh-archive-raw', 'raw/gharchive/...', 'raw', { x: 280, y: 140 }, {
    description: 'GH Archive API의 원본 JSON 데이터가 gzipped 형태로 MinIO에 저장됩니다.',
    schema: [{ column: 'raw_json', type: 'json' }]
  }),
  createStyledNode('gh-archive-events', 'bronze/gharchive_events', 'bronze_t', { x: 630, y: 0 }, {
    events: pipelineMetrics.gharchive_events, timestamp: now,
    partitionKey: 'ingested_at=yyyy-mm-dd-HH',
    description: '압축 해제 및 기본적인 스키마로 변환된 GitHub 이벤트 데이터입니다.',
    schema: [
      { column: 'actor', type: 'struct' },
      { column: 'created_at', type: 'string' },
      { column: 'id', type: 'string' },
      { column: 'org', type: 'struct' },
      { column: 'public', type: 'boolean' },
      { column: 'repo', type: 'struct' },
      { column: 'type', type: 'string' },
      { column: 'payload_raw', type: 'string' },
      { column: 'ingested_at', type: 'timestamp' },
    ]
  }),
  createStyledNode('actor-meta', 'bronze/actor_meta', 'bronze_t', { x: 630, y: 170 }, {
    events: pipelineMetrics.actor_meta, timestamp: now,
    partitionKey: 'ingested_at=yyyy-mm-dd-HH',
    description: '이벤트에서 추출한 사용자(actor)의 기본 정보.',
    schema: [
      { column: 'actor_id', type: 'long' },
      { column: 'avatar_url', type: 'string' },
      { column: 'actor_display_login', type: 'string' },
      { column: 'actor_gravatar_id', type: 'string' },
      { column: 'actor_login', type: 'string' },
      { column: 'actor_url', type: 'string' },
      { column: 'created_at', type: 'string' },
      { column: 'ingested_at', type: 'timestamp' },
    ]
  }),
  createStyledNode('repo-meta', 'bronze/repo_meta', 'bronze_t', { x: 630, y: 340 }, {
    events: pipelineMetrics.repo_meta, timestamp: now,
    description: '이벤트에서 추출한 레포지토리의 기본 정보.',
    partitionKey: 'ingested_at=yyyy-mm-dd-HH',
    schema: [
      { column: 'repo_id', type: 'long' },
      { column: 'repo_name', type: 'string' },
      { column: 'repo_url', type: 'string' },
      { column: 'created_at', type: 'string' },
      { column: 'ingested_at', type: 'timestamp' },
    ]
  }),

  // Silver Master
  createStyledNode('actor-master', 'silver/actor_master', 'silver_t', { x: 980, y: 170 }, {
    events: pipelineMetrics.actor_master, timestamp: now,
    description: '중복 제거 및 정제된 사용자 마스터 테이블.',
    partitionKey: 'write.sort-order: actor_id ASC',
    schema: [
      { column: 'actor_id', type: 'long' },
      { column: 'avatar_url', type: 'string' },
      { column: 'actor_display_login', type: 'string' },
      { column: 'actor_gravatar_id', type: 'string' },
      { column: 'actor_login', type: 'string' },
      { column: 'actor_url', type: 'string' },
      { column: 'created_at', type: 'string' },
      { column: 'ingested_at', type: 'timestamp' },
    ]
  }),
  createStyledNode('repo-master', 'silver/repo_master', 'silver_t', { x: 980, y: 340 }, {
    events: pipelineMetrics.repo_master, timestamp: now,
    description: '중복 제거 및 정제된 레포지토리 마스터 테이블.',
    partitionKey: 'write.sort-order: repo_id ASC',
    schema: [
      { column: 'repo_id', type: 'long' },
      { column: 'repo_name', type: 'string' },
      { column: 'repo_url', type: 'string' },
      { column: 'created_at', type: 'string' },
      { column: 'ingested_at', type: 'timestamp' },
    ]
  }),

  createStyledNode('watch-events', 'silver/watch_events', 'silver_t', { x: 980, y: -280 }, {
    events: pipelineMetrics.watch_events, timestamp: now,
    partitionKey: 'ingested_at=yyyy-mm-dd-HH',
    description: '정제된 Star(WatchEvent) 이벤트.',
    schema: silverEventSchema
  }),
  createStyledNode('pr-events', 'silver/pr_events', 'silver_t', { x: 980, y: -110 }, {
    events: pipelineMetrics.pr_events, timestamp: now,
    partitionKey: 'ingested_at=yyyy-mm-dd-HH',
    description: '정제된 Pull Request 이벤트.',
    schema: silverEventSchema
  }),
  createStyledNode('issues-events', 'silver/issues_events', 'silver_t', { x: 1260, y: -280 }, {
    events: pipelineMetrics.issues_events, timestamp: now,
    partitionKey: 'ingested_at=yyyy-mm-dd-HH',
    description: '정제된 Issue 이벤트.',
    schema: silverEventSchema
  }),
  createStyledNode('push-events', 'silver/push_events', 'silver_t', { x: 1260, y: -110 }, {
    events: pipelineMetrics.push_events, timestamp: now,
    partitionKey: 'ingested_at=yyyy-mm-dd-HH',
    description: '정제된 Push 이벤트.',
    schema: silverEventSchema
  }),
  createStyledNode('fork-events', 'silver/fork_events', 'silver_t', { x: 1120, y: 55 }, {
    events: pipelineMetrics.fork_events, timestamp: now,
    partitionKey: 'ingested_at=yyyy-mm-dd-HH',
    description: '정제된 Fork 이벤트.',
    schema: silverEventSchema
  }),
  createStyledNode('unified-events', 'Unified Events View', 'silver_v', { x: 1580, y: -70 }, {
    description: '다양한 GitHub 이벤트를 통합하여 제공하는 뷰.',
    schema: [{ column: 'event_type', type: 'string' }, { column: 'repo_id', type: 'bigint' }, { column: 'actor_id', type: 'bigint' }]
  }),

  // Gold Metrics
  createStyledNode('filtered-events', 'Filtered Events', 'process', { x: 1820, y: -210 }, {
    description: 'Star, Fork 이벤트만 필터링하여 시간단위 집계'
  }),
  createStyledNode('repo-metrics-hourly', 'gold/repo_hourly_metrics', 'gold_t', { x: 2170, y: -210 }, {
    events: pipelineMetrics.repo_hourly_metrics, timestamp: now,
    partitionKey: 'ingested_at=yyyy-mm-dd-HH',
    description: '시간 단위 레포지토리 메트릭 (Star, Fork 수).',
    schema: [
      { column: 'repo_name', type: 'string' },
      { column: 'repo_id', type: 'long' },
      { column: 'star_count', type: 'long' },
      { column: 'fork_count', type: 'long' },
      { column: 'ingested_at', type: 'timestamp' },
      { column: 'star_rank', type: 'integer' },
      { column: 'fork_rank', type: 'integer' },
      { column: 'prev_star_count', type: 'integer' },
      { column: 'prev_fork_count', type: 'integer' },
      { column: 'prev_star_rank', type: 'integer' },
      { column: 'prev_fork_rank', type: 'integer' },
      { column: 'star_trend', type: 'integer' },
      { column: 'fork_trend', type: 'integer' },
      { column: 'is_new', type: 'boolean' },
    ]
  }),
  createStyledNode('repo-metrics-daily', 'gold/repo_daily_metrics', 'gold_t', { x: 1820, y: 70 }, {
    events: pipelineMetrics.repo_daily_metrics, timestamp: now,
    partitionKey: 'created_date=yyyy-mm-dd',
    description: '일 단위 레포지토리 메트릭.',
    schema: [
      { column: 'repo_id', type: 'long' },
      { column: 'created_date', type: 'date' },
      { column: 'star_count', type: 'long' },
      { column: 'fork_count', type: 'long' },
      { column: 'pr_count', type: 'long' },
      { column: 'issues_count', type: 'long' },
      { column: 'push_count', type: 'long' },
    ]
  }),

  // OLTP
  createStyledNode('oltp-repo-metrics-hourly', 'OLTP_REPO_METRICS_HOURLY', 'oltp', { x: 2520, y: -210 }, {
    description: '시간별 Top 20 레포지토리 트렌드 서빙 테이블.',
  }),
  createStyledNode('oltp-repo-metrics-daily', 'OLTP_REPO_METRICS_DAILY', 'oltp', { x: 2170, y: 70 }, {
    description: '일별 레포지토리 메트릭 서빙 테이블.',
  }),

  // Actor Detail Flow
  createStyledNode('actor-detail-raw', 'bronze/actor_detail_raw', 'bronze_t', { x: 630, y: 840 }, {
    events: pipelineMetrics.actor_detail_raw, timestamp: now,
    partitionKey: 'ingested_at=yyyy-mm-dd-HH',
    description: 'GitHub API로 수집한 사용자 상세 원본 데이터.',
    schema: [
      { column: 'user_id', type: 'integer' },
      { column: 'login', type: 'string' },
      { column: 'name', type: 'string' },
      { column: 'company', type: 'string' },
      { column: 'location', type: 'string' },
      { column: 'followers_count', type: 'integer' },
      { column: 'following_count', type: 'integer' },
      { column: 'user_created_at', type: 'timestamp' },
      { column: 'user_updated_at', type: 'timestamp' },
      { column: 'ingested_at', type: 'timestamp' },
    ]
  }),
  createStyledNode('actor-detail-scd', 'silver/actor_detail_scd', 'silver_t', { x: 980, y: 840 }, {
    events: pipelineMetrics.actor_detail_scd, timestamp: now,
    partitionKey: 'ingested_at=yyyy-mm-dd-HH',
    description: '사용자 상세 정보의 변경 이력을 관리하는 SCD2 테이블.',

    schema: [
      { column: 'user_id', type: 'integer' },
      { column: 'login', type: 'string' },
      { column: 'name', type: 'string' },
      { column: 'company', type: 'string' },
      { column: 'location', type: 'string' },
      { column: 'followers_count', type: 'integer' },
      { column: 'following_count', type: 'integer' },
      { column: 'user_created_at', type: 'timestamp' },
      { column: 'user_updated_at', type: 'timestamp' },
      { column: 'ingested_at', type: 'timestamp' },
      { column: 'country', type: 'string' },
      { column: 'valid_from', type: 'timestamp' },
      { column: 'valid_to', type: 'timestamp' },
      { column: 'is_current', type: 'boolean' },
      { column: 'hash_diff', type: 'string' },
      { column: 'country_code', type: 'string' },
    ]
  }),

  // Contribution Flow
  createStyledNode('extract-actors', 'SELECT FROM EVENTS', 'process', { x: 1820, y: 490 }, {
    description: '기여도 분석을 위해 여러 테이블에서 필요한 사용자를 추출합니다.'
  }),
  createStyledNode('repo-contribution-metrics-daily', 'gold/repo_contribution_metrics_daily', 'gold_t', { x: 2170, y: 490 }, {
    events: pipelineMetrics.repo_contribution_metrics_daily, timestamp: now,
    partitionKey: 'created_date=yyyy-mm-dd',
    description: '일별 레포지토리-국가별 기여도 메트릭.',
    schema: [{ column: 'repo_id', type: 'bigint' }, { column: 'country_code', type: 'string' }, { column: 'star_event_count', type: 'integer' }, { column: 'fork_event_count', type: 'integer' }, { column: 'pr_event_count', type: 'integer' }, { column: 'issues_event_count', type: 'integer' }, { column: 'push_event_count', type: 'integer' }, { column: 'created_date', type: 'date' }]
  }),
  createStyledNode('oltp-repo-contribution-metrics-daily', 'OLTP_REPO_CONTRIBUTION_METRICS_DAILY', 'oltp', { x: 2520, y: 490 }, {
    description: '레포지토리 상세 페이지의 국가별 기여도 서빙 테이블.',
  }),
];

// New initialEdges based on the detailed Mermaid graph
export const initialEdges: Edge[] = [
  { id: 'e-api-raw', source: 'gh-archive-api', target: 'gh-archive-raw', animated: true },
  { id: 'e-raw-events', source: 'gh-archive-raw', target: 'gh-archive-events', animated: true },
  { id: 'e-events-repo-meta', source: 'gh-archive-events', target: 'repo-meta' },
  { id: 'e-events-actor-meta', source: 'gh-archive-events', target: 'actor-meta' },

  { id: 'e-repo-meta-master', source: 'repo-meta', target: 'repo-master' },
  { id: 'e-actor-meta-master', source: 'actor-meta', target: 'actor-master' },

  { id: 'e-events-watch', source: 'gh-archive-events', target: 'watch-events', animated: true },
  { id: 'e-events-pr', source: 'gh-archive-events', target: 'pr-events', animated: true },
  { id: 'e-events-issues', source: 'gh-archive-events', target: 'issues-events', animated: true },
  { id: 'e-events-push', source: 'gh-archive-events', target: 'push-events', animated: true },
  { id: 'e-events-fork', source: 'gh-archive-events', target: 'fork-events', animated: true },

  { id: 'e-watch-unified', source: 'watch-events', target: 'unified-events' },
  { id: 'e-pr-unified', source: 'pr-events', target: 'unified-events' },
  { id: 'e-issues-unified', source: 'issues-events', target: 'unified-events' },
  { id: 'e-push-unified', source: 'push-events', target: 'unified-events' },
  { id: 'e-fork-unified', source: 'fork-events', target: 'unified-events' },

  { id: 'e-unified-filtered', source: 'unified-events', target: 'filtered-events', animated: true },
  { id: 'e-filtered-hourly', source: 'filtered-events', target: 'repo-metrics-hourly', animated: true },
  { id: 'e-hourly-oltp', source: 'repo-metrics-hourly', target: 'oltp-repo-metrics-hourly', animated: true },

  { id: 'e-unified-daily', source: 'unified-events', target: 'repo-metrics-daily', animated: true },
  { id: 'e-daily-oltp', source: 'repo-metrics-daily', target: 'oltp-repo-metrics-daily', animated: true },

  { id: 'e-unified-actor-raw', source: 'unified-events', target: 'actor-detail-raw' },
  { id: 'e-openapi-actor-raw', source: 'github-open-api', target: 'actor-detail-raw', animated: true },
  { id: 'e-actor-raw-scd', source: 'actor-detail-raw', target: 'actor-detail-scd' },

  { id: 'e-actor-master-extract', source: 'actor-master', target: 'extract-actors' },
  { id: 'e-unified-extract', source: 'unified-events', target: 'extract-actors' },
  { id: 'e-daily-metrics-extract', source: 'repo-metrics-daily', target: 'extract-actors' },
  { id: 'e-actor-scd-extract', source: 'actor-detail-scd', target: 'extract-actors' },
  { id: 'e-extract-contribution', source: 'extract-actors', target: 'repo-contribution-metrics-daily', animated: true },
  { id: 'e-contribution-oltp', source: 'repo-contribution-metrics-daily', target: 'oltp-repo-contribution-metrics-daily', animated: true },
];
