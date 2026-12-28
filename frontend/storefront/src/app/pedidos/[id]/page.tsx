import { redirect } from 'next/navigation';

export default async function OrderRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect('/?painel=pedidos&pedido=' + encodeURIComponent(id));
}
