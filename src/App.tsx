import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { RepoDetail } from './pages/RepoDetail';
import { PlaceholderPage } from './pages/PlaceholderPage';
import DataPipelinePageWrapper from './pages/DataPipeline';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 10 * 60 * 1000, // 10 minutes
    }
  }
});

function App() {
  

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pipeline" element={<DataPipelinePageWrapper />} />
          <Route path="/trending" element={<PlaceholderPage title="Trending" />} />
          <Route path="/history" element={<PlaceholderPage title="History" />} />
          <Route path="/repositories/:id" element={<RepoDetail />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
