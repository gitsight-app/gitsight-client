import { useParams, useNavigate } from 'react-router-dom';
import { useGetRepoDetailInfo } from '../hooks/useGithubData';
import { MainLayout } from '../components/layout/MainLayout';
import { RepoRankingHistoryChart } from '../components/charts/RepoRankingHistoryChart';
import { RepoMetricsChart } from '../components/charts/RepoMetricsChart';
import { RepoActivityMap } from '../components/charts/RepoActivityMap';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { 
  ArrowLeft, AlertCircle, ExternalLink, Star, GitFork, 
  Eye, CircleDot, Activity, FileCode2 
} from 'lucide-react';

export const RepoDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: repoInfo, isLoading: isInfoLoading, isError: isInfoError } = useGetRepoDetailInfo(id || '');
  
  const owner = repoInfo?.owner?.login || '';
  const repoName = repoInfo?.name || '';

  return (
    <MainLayout>
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-6xl mx-auto pt-4">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" className="shrink-0" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  {isInfoLoading ? (
                    <Skeleton className="h-8 w-48" />
                  ) : (
                    <>
                      {owner} / <span className="text-blue-600">{repoName}</span>
                    </>
                  )}
                </h1>
                {!isInfoLoading && repoInfo?.language && (
                  <Badge variant="secondary" className="bg-slate-100 text-slate-600">{repoInfo.language}</Badge>
                )}
              </div>
              <div className="text-sm text-slate-500 mt-1 max-w-2xl line-clamp-2">
                {isInfoLoading ? <Skeleton className="h-4 w-64 mt-1" /> : repoInfo?.description || 'No description provided.'}
              </div>
            </div>
          </div>
          
          <Button 
            className="shrink-0 bg-slate-900 hover:bg-slate-800 text-white" 
            onClick={() => window.open(repoInfo?.html_url || `https://github.com/repositories/${id}`, '_blank', 'noopener,noreferrer')}
            disabled={isInfoLoading}
          >
            GitHub에서 보기 <ExternalLink className="w-4 h-4 ml-2" />
          </Button>
        </div>

        {/* Stats Grid */}
        {isInfoError ? (
          <div className="text-red-500 p-4 bg-red-50 rounded-lg shadow-sm flex items-center">
            <AlertCircle className="mr-2 h-5 w-5" /> 레포지토리 정보를 불러오지 못했습니다.
          </div>
        ) : isInfoLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
          </div>
        ) : repoInfo && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">Stars & Watchers</CardTitle>
                <Star className="h-4 w-4 text-amber-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">{repoInfo.stargazers_count?.toLocaleString()}</div>
                <p className="text-xs text-slate-500 mt-1 flex items-center">
                  <Eye className="w-3 h-3 mr-1" /> {repoInfo.subscribers_count?.toLocaleString()} watching
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">Forks & Network</CardTitle>
                <GitFork className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">{repoInfo.forks_count?.toLocaleString()}</div>
                <p className="text-xs text-slate-500 mt-1 flex items-center">
                  <Activity className="w-3 h-3 mr-1 text-purple-500" /> {repoInfo.network_count?.toLocaleString()} in network
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">Issues</CardTitle>
                <CircleDot className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">{repoInfo.open_issues_count?.toLocaleString()} <span className="text-sm font-normal text-slate-500">Open</span></div>
                <p className="text-xs text-slate-500 mt-1 flex items-center">
                  (Includes PRs)
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">Details</CardTitle>
                <FileCode2 className="h-4 w-4 text-indigo-500" />
              </CardHeader>
              <CardContent>
                <div className="text-sm font-bold text-slate-900 truncate" title={repoInfo.license?.name || 'No License'}>
                  {repoInfo.license?.name || 'No License'}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Created: {new Date(repoInfo.created_at).toLocaleDateString()}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
        
        {/* History Chart Section */}
        <Card className="border-slate-200 shadow-sm min-h-[700px]">
          <RepoRankingHistoryChart repoId={Number(id)} repoName={repoName} hideDetailButton={true} />
        </Card>

        {/* Activity Trends Chart Section */}
        <RepoMetricsChart repoId={id || ''} />

        {/* Repo Activity Map Section */}
        <RepoActivityMap repoId={id || ''} />

      </div>
    </MainLayout>
  );
};
