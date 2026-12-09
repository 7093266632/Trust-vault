import { BrowserRouter } from 'react-router-dom';
import { VaultProvider } from './context/VaultContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <VaultProvider>
        <AppRoutes />
      </VaultProvider>
    </BrowserRouter>
  );
}
