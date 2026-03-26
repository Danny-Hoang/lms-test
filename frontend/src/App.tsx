import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ClassesPage from './pages/ClassesPage';
import ParentsPage from './pages/ParentsPage';
import SubscriptionsPage from './pages/SubscriptionsPage';
import StudentsPage from './pages/StudentsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<ClassesPage />} />
        <Route path="classes" element={<ClassesPage />} />
        <Route path="parents" element={<ParentsPage />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="subscriptions" element={<SubscriptionsPage />} />
      </Route>
    </Routes>
  );
}
