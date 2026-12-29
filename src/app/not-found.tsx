import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="text-center space-y-4">
        <h1 className="text-5xl font-bold text-primary">404</h1>
        <p className="text-lg text-muted-foreground">Oops! Page not found</p>
        <Link href="/" className="reg-btn-navy inline-flex">
          Return to Home
        </Link>
      </div>
    </div>
  );
}
