import AuthLayout from '@/components/kf/AuthLayout';
import RegisterForm from '@/components/kf/RegisterForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Registrace' };

export default function RegisterPage() {
  return (
    <AuthLayout tab="register">
      <RegisterForm />
    </AuthLayout>
  );
}
