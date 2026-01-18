import Navigation from './Navigation';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex">
      <Navigation />
      <main className="flex-1 p-8">
        {children}
      </main>
    </div>
  );
}

