import { redirect } from 'next/navigation';

export default function OrdersRoute() {
  redirect('/?painel=pedidos');
}
