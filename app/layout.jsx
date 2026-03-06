import "./globals.css";

export const metadata = {
  title: "Flappy Skyline",
  description: "Flappy Bird clone built with Next.js and Tailwind CSS",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-deep-ocean font-grotesk text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
