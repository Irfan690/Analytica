import { SimulationPeak, SimulationArgs } from '../chromatography/simulatorRenderer';

export function renderSimulationTable(
  peaks: SimulationPeak[],
  args?: SimulationArgs,
  tableBodyId: string = 'sim-peaks-table-body',
  statusBadgeId: string = 'sim-status-badge'
): void {
  const tbody = document.getElementById(tableBodyId);
  const badge = document.getElementById(statusBadgeId);
  if (!tbody) return;

  tbody.innerHTML = '';
  let minRs = 999;
  const anyNoElution = peaks.some(p => p.didNotElute);

  peaks.forEach((peak, i) => {
    if (i > 0 && peak.rs !== null && peak.rs !== undefined && peak.rs < minRs) {
      minRs = peak.rs;
    }

    let statusClass = 'text-emerald-400 font-semibold bg-emerald-950/40 px-1 rounded border border-emerald-900/30';
    if (peak.status === 'Co-eluting') statusClass = 'text-rose-400 font-bold bg-rose-950/40 px-1 rounded border border-rose-900/30';
    if (peak.status === 'Partial Overlap') statusClass = 'text-amber-400 font-bold bg-amber-950/40 px-1 rounded border border-amber-900/30';
    if (peak.status === 'On Column / No Elution') statusClass = 'text-red-400 font-bold bg-red-950/40 px-1 rounded border border-red-900/30';

    const tr = document.createElement('tr');
    tr.className = "border-b border-slate-900 hover:bg-slate-900/40 transition text-slate-300";
    
    const tr_html = peak.didNotElute ? `
      <td class="p-2.5 pl-3.5 font-bold text-slate-300 text-center">${i + 1}</td>
      <td class="p-2.5 font-semibold text-slate-200">${peak.name}</td>
      <td class="p-2.5 text-center font-mono font-bold text-rose-500">No Elution</td>
      <td class="p-2.5 text-center font-mono text-slate-500">—</td>
      <td class="p-2.5 text-center font-mono text-slate-500">—</td>
      <td class="p-2.5 text-center font-mono text-slate-500">N/A</td>
      <td class="p-2.5 text-center font-mono text-slate-500">0.0 mAU</td>
      <td class="p-2.5 pr-3.5 text-right"><span class="${statusClass} text-[10px] uppercase font-bold tracking-wider text-red-400">No Elution</span></td>
    ` : `
      <td class="p-2.5 pl-3.5 font-bold text-slate-300 text-center">${i + 1}</td>
      <td class="p-2.5 font-semibold text-slate-200">${peak.name}</td>
      <td class="p-2.5 text-center font-mono font-bold text-slate-250">${peak.tr.toFixed(2)} min</td>
      <td class="p-2.5 text-center font-mono text-slate-400">${peak.tailing.toFixed(2)}</td>
      <td class="p-2.5 text-center font-mono text-slate-300">${i === 0 ? '<span class="text-slate-500">1.00 (Ref)</span>' : (peak.alpha === null || peak.alpha === undefined || isNaN(peak.alpha) ? '<span class="text-slate-500">N/A</span>' : peak.alpha.toFixed(2))}</td>
      <td class="p-2.5 text-center font-mono">${i === 0 ? '<span class="text-slate-500">N/A (First)</span>' : (peak.rs === null || peak.rs === undefined ? '<span class="text-slate-500">N/A</span>' : `<span class="${peak.rs < 1.5 ? 'text-rose-400 font-bold bg-rose-950/20 px-1 rounded' : 'text-teal-400 font-semibold bg-teal-950/20 px-1 rounded'}">${peak.rs.toFixed(2)}</span>`)}</td>
      <td class="p-2.5 text-center font-mono text-slate-300">${peak.height.toFixed(1)} mAU</td>
      <td class="p-2.5 pr-3.5 text-right"><span class="${statusClass} text-[10px] uppercase font-bold tracking-wider">${peak.status}</span></td>
    `;
    
    tr.innerHTML = tr_html;
    tbody.appendChild(tr);
  });

  if (badge) {
    // Global status badge rendering
    if (anyNoElution) {
      badge.className = "text-[9px] bg-red-950/60 text-red-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide border border-red-900/40 animate-pulse";
      badge.textContent = "Incomplete Elution (Compounds Retained)";
    } else if (peaks.length <= 1) {
      badge.className = "text-[9px] bg-emerald-950/60 text-emerald-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide border border-emerald-900/40";
      badge.textContent = "Fully Resolved";
    } else if (minRs < 1.0) {
      badge.className = "text-[9px] bg-rose-950/60 text-rose-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide border border-rose-900/40 animate-pulse";
      badge.textContent = "Co-elution Warning (Rs < 1.0)";
    } else if (minRs < 1.5) {
      badge.className = "text-[9px] bg-amber-950/60 text-amber-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide border border-amber-900/40";
      badge.textContent = "Critical Overlap (Rs < 1.5)";
    } else {
      badge.className = "text-[9px] bg-emerald-950/60 text-emerald-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide border border-emerald-900/40";
      badge.textContent = "Baseline Resolved (Rs >= 1.5)";
    }
  }
}

if (typeof window !== 'undefined') {
  (window as any).renderSimulationTable = renderSimulationTable;
}
