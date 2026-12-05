import type { Metadata } from 'next';
import { AdminDesk } from '../../components/admin-desk';

export const metadata: Metadata = { title: 'Área editorial | Giro Alvinegro', robots: { index: false, follow: false } };

export default function AdminPage() {
  return <AdminDesk />;
}
