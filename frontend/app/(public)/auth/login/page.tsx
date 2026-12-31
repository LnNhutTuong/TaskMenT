import { LoginPage } from "@/components/auth/login-page";

export default async function Login({ searchParams }: { searchParams: Promise<{ loi?: string }> }) {
  const { loi } = await searchParams;
  return (
    <div>
      <LoginPage loi={loi} />
    </div>
  );
}