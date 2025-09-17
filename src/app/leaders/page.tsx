export const dynamic = 'force-dynamic';
import { redirect } from 'next/navigation';

export default function Page() {
  // Redirect root /leaders to the list page so routes are consistent
  redirect('/leaders/list');
}
