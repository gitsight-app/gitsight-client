import { MainLayout } from '../components/layout/MainLayout';

export const PlaceholderPage = ({ title }: { title: string }) => {
  return (
    <MainLayout>
      <div className="flex flex-col items-center justify-center h-[60vh] text-slate-500 animate-in fade-in duration-500">
        <h1 className="text-3xl font-bold text-slate-900 mb-4">{title}</h1>
        <p>이 페이지는 준비 중입니다.</p>
      </div>
    </MainLayout>
  );
};
