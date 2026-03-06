import FlappyGame from "../components/flappy-game";

export default function HomePage() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-3 py-6 sm:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(255,255,255,0.24),transparent_24%),radial-gradient(circle_at_82%_14%,rgba(255,255,255,0.2),transparent_21%),linear-gradient(155deg,#07213f,#0f3f79_45%,#145fb8)]" />
      <FlappyGame />
    </main>
  );
}
