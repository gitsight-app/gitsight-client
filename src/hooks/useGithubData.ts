import { useQuery } from '@tanstack/react-query';
import type { GithubRepoDetail } from '../types/github';

export const useGetRepoDetailInfo = (repoId: string | number) => {
  return useQuery<GithubRepoDetail>({
    queryKey: ['repoDetailInfo', repoId],
    queryFn: async () => {
      if (!repoId) throw new Error('Repo ID is missing');
      
      const response = await fetch(`https://api.github.com/repositories/${repoId}`);
      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      return data;
    },
    enabled: !!repoId,
  });
};