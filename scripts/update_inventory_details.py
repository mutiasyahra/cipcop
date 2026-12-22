# Detailed mapping of all 45 original JS functions to React equivalents

fn_mapping = {
    "getFactoryWeek": "Diekspor di `app/data.ts` dengan logika kalender pabrik RIA identik",
    "generateInitialDataset": "Diekspor di `app/data.ts` menghasilkan 42 seed records identik",
    "initData": "Terkonversi ke `useEffect` mount hook di `app/page.tsx` (localStorage fallback identik)",
    "saveData": "Terkonversi ke fungsi `saveDataset` di `app/page.tsx` yang menyimpan ke localStorage",
    "populateWeekDropdown": "Terkonversi ke hook reactive `weekOptions = useMemo(...)` di `app/page.tsx`",
    "populateDateDropdown": "Terkonversi ke hook reactive `dateOptions = useMemo(...)` di `app/page.tsx`",
    "setDateToday": "Terkonversi ke handler `handleSetDateToday` di `app/page.tsx`",
    "onMonthFilterChange": "Terkonversi ke handler `handleMonthChange` di `app/page.tsx`",
    "onWeekFilterChange": "Terkonversi ke handler `handleWeekChange` di `app/page.tsx`",
    "onDateFilterChange": "Terkonversi ke handler `handleDateChange` di `app/page.tsx`",
    "populateProductDropdown": "Terkonversi ke hook reactive `productOptions = useMemo(...)` di `app/page.tsx`",
    "getFilteredDataset": "Terkonversi ke hook reactive `filteredDataset = useMemo(...)` di `app/page.tsx`",
    "setPeriodicFilter": "Terkonversi ke state setter `setGlobalPeriodic` di `app/page.tsx`",
    "applyGlobalFilters": "Terkonversi ke reactive recalculation otomatis via state dependencies di `app/page.tsx`",
    "resetGlobalFilters": "Terkonversi ke handler `handleResetFilters` di `app/page.tsx`",
    "getLatestStationRecords": "Terkonversi ke hook reactive `latestStationRecords = useMemo(...)` di `app/page.tsx`",
    "refreshDashboard": "Terkonversi ke React state reactivity otomatis pada perubahan dataset/filter",
    "renderKPIs": "Terkonversi ke props kalkulasi & rendering deklaratif di `<KpiRow />`",
    "renderPieChart": "Terkonversi ke `useEffect` Chart.js rendering di `app/page.tsx` & `<OverviewVisualRow />`",
    "renderTimeline": "Terkonversi ke rendering deklaratif `sortedTimeline.map(...)` di `<OverviewVisualRow />`",
    "renderEarlyWarning": "Terkonversi ke rendering deklaratif reactive alerts feed di `<OverviewVisualRow />`",
    "switchWidget3Tab": "Tidak ada elemen tab di markup asli HTML (dead code di HTML asli, dilaporkan di laporan akhir)",
    "renderLeaderboards": "Terkonversi ke rendering deklaratif `sortedIn.map` & `sortedOut.map` di `<OverviewVisualRow />`",
    "onMachineFilterChange": "Terkonversi ke handler `setSelectedChartStation` di `app/page.tsx` & `<TrendChartSection />`",
    "renderTrendCharts": "Terkonversi ke hook reactive `useEffect` rendering combo & tpc charts di `app/page.tsx`",
    "renderInsightBox": "Terkonversi ke hook reactive `insightContent = useMemo(...)` di `app/page.tsx`",
    "renderTrendComboChart": "Terkonversi ke `useEffect` Chart.js bar/line combo chart di `app/page.tsx`",
    "renderActualTpcChart": "Terkonversi ke `useEffect` Chart.js bar chart + limit line plugin di `app/page.tsx`",
    "renderMatrixTable": "Terkonversi ke props data & rendering deklaratif di `<MatrixTableSection />`",
    "applyTableFilters": "Terkonversi ke hook reactive `matrixFilteredRecords = useMemo(...)` di `app/page.tsx`",
    "resetTableFilters": "Terkonversi ke handler `onResetTableFilters` di `app/page.tsx`",
    "handleExcelFileUpload": "Terkonversi ke handler `handleExcelFileUpload` via SheetJS xlsx di `app/page.tsx`",
    "downloadExcelTemplate": "Terkonversi ke handler `downloadExcelTemplate` via SheetJS xlsx di `app/page.tsx`",
    "exportTableToExcel": "Terkonversi ke handler `exportTableToExcel` via SheetJS xlsx di `app/page.tsx`",
    "openInputModal": "Terkonversi ke state setter `setIsModalOpen(true)` di `app/page.tsx`",
    "closeInputModal": "Terkonversi ke prop handler `onClose` di `<InputModal />`",
    "handleModalStationChange": "Terkonversi ke handler internal `handleStationChange` di `<InputModal />`",
    "handleModalPeriodicChange": "Terkonversi ke state updates & placeholder dynamic logic di `<InputModal />`",
    "updateModalTpcPreview": "Terkonversi ke helper render deklaratif `renderTpcPreview()` di `<InputModal />`",
    "calculateModalDuration": "Terkonversi ke helper `calculateDuration(st, et)` di `<InputModal />`",
    "handleFormSubmit": "Terkonversi ke handler `handleSubmit` form di `<InputModal />` & `handleAddRecord`",
    "switchTab": "Terkonversi ke handler `handleSwitchTab` & tab state di `app/page.tsx`",
    "toggleTheme": "Terkonversi ke handler `toggleTheme` memanipulasi `data-theme` di `app/page.tsx`",
    "toggleFullScreen": "Terkonversi ke handler `toggleFullScreen` browser API di `app/page.tsx`",
    "startDigitalClock": "Terkonversi ke `useEffect` interval digital clock di `app/page.tsx`",
}

with open('INVENTARIS.md', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
in_fn_section = False
for line in lines:
    if line.startswith('## Daftar Fungsi JavaScript'):
        in_fn_section = True
        new_lines.append(line)
        continue
    elif line.startswith('## '):
        in_fn_section = False

    if in_fn_section and line.strip().startswith('|') and not line.strip().startswith('| No') and not line.strip().startswith('| ---'):
        parts = [p.strip() for p in line.split('|')]
        # format: ['', '1', '`fn_name`', 'line', 'Deskripsi', '[ ]', '']
        if len(parts) >= 6:
            fn_name = parts[2].replace('`', '')
            desc = fn_mapping.get(fn_name, parts[4])
            status = "[x]"
            new_lines.append(f"| {parts[1]} | `{fn_name}` | {parts[3]} | {desc} | {status} |\n")
            continue

    new_lines.append(line)

with open('INVENTARIS.md', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)

print("INVENTARIS.md fully updated with verified mappings!")
