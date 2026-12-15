import { FauxPhoto, type SceneId } from "./scenes";

// Ilustrasi kecil untuk bagian "Cara kerja". Murni CSS (tanpa JS di klien).

const QR_SIZE = 21;

function isFinder(x: number, y: number): boolean {
  const inBox = (bx: number, by: number) => x >= bx && x < bx + 7 && y >= by && y < by + 7;
  return inBox(0, 0) || inBox(QR_SIZE - 7, 0) || inBox(0, QR_SIZE - 7);
}

// Pola "QR" deterministik (dekorasi, bukan QR yang bisa dipindai).
const QR_CELLS: [number, number][] = [];
for (let y = 0; y < QR_SIZE; y++) {
  for (let x = 0; x < QR_SIZE; x++) {
    if (!isFinder(x, y) && (x * 7 + y * 13 + x * y) % 5 < 2) QR_CELLS.push([x, y]);
  }
}

function Finder({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={7} height={7} rx={1.2} fill="currentColor" />
      <rect x={x + 1} y={y + 1} width={5} height={5} rx={0.8} fill="white" />
      <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.6} fill="currentColor" />
    </g>
  );
}

export function QrVisual() {
  return (
    <div className="relative mx-auto w-40 -rotate-3 rounded-2xl bg-white p-4 text-ink shadow-xl">
      <p className="mb-2 text-center font-hand text-xl leading-none text-coral">Scan di sini ya!</p>
      <div className="relative">
        <svg viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`} className="w-full" aria-hidden>
          <Finder x={0} y={0} />
          <Finder x={QR_SIZE - 7} y={0} />
          <Finder x={0} y={QR_SIZE - 7} />
          {QR_CELLS.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x + 0.08} y={y + 0.08} width={0.84} height={0.84} rx={0.2} fill="currentColor" />
          ))}
        </svg>
        <span className="absolute inset-x-[-6%] h-0.5 animate-scan rounded-full bg-coral shadow-[0_0_12px_2px_var(--color-coral)]" />
      </div>
    </div>
  );
}

const UPLOAD_ROWS: { scene: SceneId; delay: string }[] = [
  { scene: "pelaminan", delay: "0s" },
  { scene: "geng", delay: "0.6s" },
  { scene: "kue", delay: "1.2s" },
];

export function UploadVisual() {
  return (
    <div className="mx-auto w-48 rotate-2 rounded-[1.6rem] bg-ink p-2 shadow-xl ring-1 ring-white/15">
      <div className="space-y-2.5 rounded-[1.2rem] bg-paper p-3">
        {UPLOAD_ROWS.map((r) => (
          <div key={r.scene} className="flex items-center gap-2">
            <FauxPhoto scene={r.scene} className="size-9 shrink-0 rounded-md" />
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/10">
              <div className="h-full animate-fill rounded-full bg-coral" style={{ animationDelay: r.delay }} />
            </div>
          </div>
        ))}
        <div className="rounded-lg bg-coral py-1.5 text-center text-xs font-bold text-white">Kirim 3 foto</div>
      </div>
    </div>
  );
}

const SCREEN_SCENES: SceneId[] = ["pelaminan", "selfie", "pesta"];

export function ScreenVisual() {
  return (
    <div className="mx-auto w-56">
      <div className="rounded-xl bg-ink p-1.5 shadow-xl ring-1 ring-white/15">
        <div className="relative aspect-video overflow-hidden rounded-lg bg-night">
          {SCREEN_SCENES.map((scene, i) => (
            <div
              key={scene}
              className="absolute inset-0 grid animate-cycle place-items-center opacity-0"
              style={{ animationDelay: `${i * 3}s` }}
            >
              <div className="-rotate-2 bg-white p-1 pb-3 shadow-lg">
                <FauxPhoto scene={scene} className="size-16" />
              </div>
            </div>
          ))}
          <span className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded-full bg-black/50 px-1.5 py-0.5 text-[8px] font-bold text-white">
            <span className="size-1.5 animate-live rounded-full bg-coral" /> LIVE
          </span>
        </div>
      </div>
      <div className="mx-auto h-3 w-8 bg-white/20" />
      <div className="mx-auto h-1 w-20 rounded-full bg-white/20" />
    </div>
  );
}
