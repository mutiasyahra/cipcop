import re

with open('dashboard-cip-cop.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Station master lines: 3284 to 3411
station_master_raw = lines[3283:3411]

# DB_KEY and helper lines: 3412 to 3438
helper_raw = lines[3412:3438]

# generateInitialDataset lines: 3446 to 4113
dataset_raw = lines[3446:4113]

ts_content = []
ts_content.append("// Data dan Registry Master Line RIA")
ts_content.append("// Diekstrak persis dari dashboard-cip-cop.html (baris 3284-4113)\n")
ts_content.append("export interface StationInfo {")
ts_content.append("  name: string;")
ts_content.append("  desc: string;")
ts_content.append("  cat: string;")
ts_content.append("  line: string;")
ts_content.append("  isContact: boolean;")
ts_content.append("  defaultPeriod: string;")
ts_content.append("  daysInterval: number | null;")
ts_content.append("}\n")

ts_content.append("export interface SanitasiRecord {")
ts_content.append("  no: number;")
ts_content.append("  tanggal: string;")
ts_content.append("  shift: number;")
ts_content.append("  product: string;")
ts_content.append("  stationKey: string;")
ts_content.append("  stationName?: string;")
ts_content.append("  periodic: string;")
ts_content.append("  batchId: string | null;")
ts_content.append("  stdTpc: number;")
ts_content.append("  resultTpc: number | null;")
ts_content.append("  status: string;")
ts_content.append("  statusTpc?: string;")
ts_content.append("  pic: string;")
ts_content.append("  spv: string;")
ts_content.append("  category?: string;")
ts_content.append("  line?: string;")
ts_content.append("  isContact?: boolean;")
ts_content.append("  jadwalCleaning?: string | null;")
ts_content.append("  dueDate?: string | null;")
ts_content.append("  tanggalPelaksanaan?: string;")
ts_content.append("  waktuMulai?: string | null;")
ts_content.append("  waktuSelesai?: string | null;")
ts_content.append("  durasiAktual?: number | null;")
ts_content.append("  daysLeft?: number | null;")
ts_content.append("  statusJadwal?: string;")
ts_content.append("}\n")

# Process station_master_raw
# Replace 'const STATION_MASTER = {' with 'export const STATION_MASTER: Record<string, StationInfo> = {'
station_code = "".join(station_master_raw)
station_code = re.sub(r'const\s+STATION_MASTER\s*=\s*\{', 'export const STATION_MASTER: Record<string, StationInfo> = {', station_code)
# Remove leading indentation (6 spaces)
station_lines = [l[6:] if l.startswith('      ') else l for l in station_code.splitlines()]
ts_content.append("\n".join(station_lines))
ts_content.append("\nexport const DB_KEY = \"ria_sanitasi_matriks_v9\";\n")

# Process getFactoryWeek
fn_factory_week = """export function getFactoryWeek(d: Date | string): number {
  let dateObj: Date;
  if (!(d instanceof Date) || isNaN(d.getTime())) {
    dateObj = new Date(d);
  } else {
    dateObj = d;
  }
  const date = new Date(
    Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()),
  );
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const iso = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return iso - 1; // Konvensi kalender operasional RIA
}
"""
ts_content.append(fn_factory_week)

# Process generateInitialDataset
dataset_code = "".join(dataset_raw)
dataset_code = re.sub(r'function\s+generateInitialDataset\(\)\s*\{', 'export function generateInitialDataset(): SanitasiRecord[] {', dataset_code)
# Format typing
dataset_lines = [l[6:] if l.startswith('      ') else l for l in dataset_code.splitlines()]
dataset_ts = "\n".join(dataset_lines)

# Fix startByShift and durationByNo typing inside
dataset_ts = dataset_ts.replace('const startByShift = { 1: [6,20], 2: [14,25], 3: [22,10] };', 'const startByShift: Record<number, [number, number]> = { 1: [6, 20], 2: [14, 25], 3: [22, 10] };')
dataset_ts = dataset_ts.replace('(item) => {', '(item: any): SanitasiRecord => {')
dataset_ts = dataset_ts.replace('const fmt2 = (n) => String(n).padStart(2, "0");', 'const fmt2 = (n: number) => String(n).padStart(2, "0");')

ts_content.append(dataset_ts)

with open('app/data.ts', 'w', encoding='utf-8') as f:
    f.write("\n".join(ts_content))

print("Successfully generated app/data.ts")
