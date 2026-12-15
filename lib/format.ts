const TIME_ZONE = "Asia/Jakarta";

/** Kolom DATE (YYYY-MM-DD) -> "Sabtu, 20 Desember 2026" */
export function formatEventDate(date: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00+07:00`));
}

/** timestamptz -> "20 Des 2026, 19.30 WIB" */
export function formatDateTime(value: Date): string {
  const text = new Intl.DateTimeFormat("id-ID", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
  return `${text} WIB`;
}
