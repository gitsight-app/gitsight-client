import { MainLayout } from '../components/layout/MainLayout';
import { TimeTrendDashboard } from '../components/dashboard/TimeTrendDashboard';

export const Dashboard = () => {
  return (
    <MainLayout>
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="mb-8 pt-4">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">시간대별 레포지토리 트렌드</h1>
          <p className="text-slate-500 mt-2">시간에 따른 GitHub 실시간 트렌드 변화를 확인하세요.</p>
        </div>

        <TimeTrendDashboard />
      </div>
    </MainLayout>
  );
};


