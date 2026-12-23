import { Suspense } from 'react';
import AuthLayout from '@/components/kf/AuthLayout';
import LoginForm from '@/components/kf/LoginForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Přihlášení' };

export default function LoginPage() {
  return (
    <AuthLayout tab="login">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
