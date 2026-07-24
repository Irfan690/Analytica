export interface SimulationPeak {
  name: string;
  tr: number;
  height: number;
  w: number;
  tailing: number;
  didNotElute?: boolean;
  status?: string;
  rs?: number | null;
  alpha?: number | null;
}

export interface SimulationArgs {
  runtime?: number;
  column?: string;
  length?: number;
  id?: number;
  particle?: number;
  pore?: number;
  flow?: number;
  temp?: number;
  wavelength?: number;
  ph?: number;
  modifier?: string;
  elution?: string;
  pct?: number;
  gradStart?: number;
  gradEnd?: number;
  gradTime?: number;
}

export function renderSimulationCanvas(
  peaks: SimulationPeak[],
  args?: SimulationArgs,
  svgElementId: string = 'chromatogram-svg'
): void {
  const svg = document.getElementById(svgElementId);
  if (!svg) return;

  svg.innerHTML = '';

  // Draw coordinate grid lines and axes
  const width = 800;
  const height = 300;
  const padding = 45;

  // Set visual x-axis limit strictly to the physical acquisition Method Run Time
  const simTimeLimit = (args && args.runtime) ? args.runtime : 15.0;

  // Draw background grid lines
  for (let y = padding; y <= height - padding; y += 42) {
    const gridLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    gridLine.setAttribute("x1", String(padding));
    gridLine.setAttribute("y1", String(y));
    gridLine.setAttribute("x2", String(width - padding));
    gridLine.setAttribute("y2", String(y));
    gridLine.setAttribute("stroke", "#1e293b");
    gridLine.setAttribute("stroke-width", "1");
    if (y === height - padding) {
      gridLine.setAttribute("stroke", "#475569");
      gridLine.setAttribute("stroke-width", "2");
    }
    svg.appendChild(gridLine);
  }

  // Draw baseline axis ticks dynamically depending on simTimeLimit density
  let tickStep = 2;
  if (simTimeLimit > 30) {
    tickStep = 5;
  } else if (simTimeLimit <= 10) {
    tickStep = 1;
  }

  for (let t = 0; t <= simTimeLimit; t += tickStep) {
    const x = padding + (t / simTimeLimit) * (width - 2 * padding);
    
    // Vertical tick line
    const tickLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    tickLine.setAttribute("x1", String(x));
    tickLine.setAttribute("y1", String(height - padding));
    tickLine.setAttribute("x2", String(x));
    tickLine.setAttribute("y2", String(height - padding + 5));
    tickLine.setAttribute("stroke", "#64748b");
    tickLine.setAttribute("stroke-width", "1.5");
    svg.appendChild(tickLine);

    // Tick text label
    const tickText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    tickText.setAttribute("x", String(x));
    tickText.setAttribute("y", String(height - padding + 18));
    tickText.setAttribute("fill", "#94a3b8");
    tickText.setAttribute("text-anchor", "middle");
    tickText.setAttribute("font-size", "10px");
    tickText.textContent = t + " min";
    svg.appendChild(tickText);
  }

  // Calculate dead volume and dead time t0_val dynamically based on the exact physical column dimensions & flow
  let t0_val = 1.5;
  if (args && args.id && args.length && args.flow) {
    const radius_cm = args.id / 20; // diameter (mm) to radius (cm)
    const length_cm = args.length / 10; // length (mm) to cm
    const actualPore = (args.column === 'wide-pore-C18' || args.pore === 300) ? 300 : 100;
    let epsilon_t = 0.65;
    if (args.particle === 2.7) epsilon_t = 0.55;
    if (actualPore === 300) epsilon_t = 0.68;
    const colVolume = Math.PI * radius_cm * radius_cm * length_cm * epsilon_t; // column volume in mL including porosity
    t0_val = colVolume / args.flow; // dead time in minutes
  }

  // Generate coordinates of the Chromatogram path
  const pathPoints: string[] = [];
  const xStep = 1.0;
  const svgTimeScale = (width - 2 * padding) / simTimeLimit;

  for (let sx = padding; sx <= width - padding; sx += xStep) {
    // Convert SVG X coordinate back to Simulated Chromatogram time
    const t = ((sx - padding) / svgTimeScale);
    let sumY = 0;

    // For each peak, calculate asymmetric split-Gaussian intensity
    peaks.forEach(peak => {
      const tr = peak.tr;
      const h = peak.height;
      const w = peak.w;
      const as = peak.tailing;

      // Calculate standard deviation sigma (split by peak center to implement tailing factor As)
      const sigma_base = w / 4;
      const sigma_1 = (2 * sigma_base) / (1 + as);
      const sigma_2 = as * sigma_1;

      if (t > 0 && Math.abs(t - tr) < w * 2.5) {
        const sigma = t < tr ? sigma_1 : sigma_2;
        const intensity = h * Math.exp(-Math.pow(t - tr, 2) / (2 * Math.pow(sigma, 2)));
        sumY += intensity;
      }
    });

    // Add subtle baseline noise and solvent front dead peak at physical t0_val
    const baselineFluctuation = Math.sin(t * 3.5) * 0.15 + (Math.random() - 0.5) * 0.1;
    
    let solventFrontPeak = 0;
    if (Math.abs(t - t0_val) < 0.2) {
      solventFrontPeak = 22 * Math.exp(-Math.pow(t - t0_val, 2) / 0.005);
    }

    const finalAU = sumY + baselineFluctuation + solventFrontPeak;
    const sy = (height - padding) - (finalAU / 200) * (height - 2 * padding);
    
    pathPoints.push(`${sx},${Math.min(height - padding, sy)}`);
  }

  // Draw physical dead time t0 vertical indicator line
  const t0_x = padding + (t0_val / simTimeLimit) * (width - 2 * padding);
  if (t0_x >= padding && t0_x <= width - padding) {
    const t0Line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    t0Line.setAttribute("x1", String(t0_x));
    t0Line.setAttribute("y1", String(padding));
    t0Line.setAttribute("x2", String(t0_x));
    t0Line.setAttribute("y2", String(height - padding));
    t0Line.setAttribute("stroke", "rgba(148, 163, 184, 0.25)");
    t0Line.setAttribute("stroke-dasharray", "2,3");
    svg.appendChild(t0Line);

    // Draw solvent front dead volume text
    const t0_text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t0_text.setAttribute("x", String(t0_x));
    t0_text.setAttribute("y", String(height - padding - 26));
    t0_text.setAttribute("fill", "#64748b");
    t0_text.setAttribute("font-size", "8.5px");
    t0_text.setAttribute("font-family", "monospace");
    t0_text.setAttribute("text-anchor", "middle");
    t0_text.textContent = `t₀ (${t0_val.toFixed(2)} min)`;
    svg.appendChild(t0_text);
  }

  // Draw chromatogram line
  const chromatogramPath = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  chromatogramPath.setAttribute("fill", "none");
  chromatogramPath.setAttribute("stroke", "#10b981");
  chromatogramPath.setAttribute("stroke-width", "2.2");
  chromatogramPath.setAttribute("points", pathPoints.join(" "));
  svg.appendChild(chromatogramPath);

  // Render dynamic HUD overlay representing system parameters on top of the SVG
  if (args) {
    const hudLeft = document.createElementNS("http://www.w3.org/2000/svg", "text");
    hudLeft.setAttribute("x", String(padding + 10));
    hudLeft.setAttribute("y", String(padding - 15));
    hudLeft.setAttribute("fill", "#38bdf8"); // sky-400
    hudLeft.setAttribute("font-size", "10px");
    hudLeft.setAttribute("font-family", "monospace");
    hudLeft.setAttribute("font-weight", "bold");
    
    const colDesc = `${args.column || ''} (${args.length || ''}x${args.id || ''}mm, ${args.particle || ''}µm)`;
    let mobileDesc = `pH ${(args.ph !== undefined && args.ph !== null ? args.ph : 0).toFixed(1)} | ${args.modifier === 'methanol' ? 'MeOH' : 'MeCN'}`;
    if (args.elution === 'isocratic') {
      mobileDesc += ` (${args.pct || ''}% B)`;
    } else {
      mobileDesc += ` Grad (${args.gradStart || ''}%→${args.gradEnd || ''}% B / ${args.gradTime || ''} min)`;
    }
    hudLeft.textContent = `${colDesc} │ ${mobileDesc}`;
    svg.appendChild(hudLeft);

    const hudRight = document.createElementNS("http://www.w3.org/2000/svg", "text");
    hudRight.setAttribute("x", String(width - padding - 10));
    hudRight.setAttribute("y", String(padding - 15));
    hudRight.setAttribute("fill", "#64748b"); // slate-400
    hudRight.setAttribute("font-size", "10px");
    hudRight.setAttribute("font-family", "monospace");
    hudRight.setAttribute("text-anchor", "end");
    hudRight.textContent = `${(args.flow !== undefined && args.flow !== null ? args.flow : 0).toFixed(1)} mL/min │ ${args.temp || ''}°C │ λ: ${args.wavelength || ''}nm`;
    svg.appendChild(hudRight);
  }

  // Render peak number badges and flags
  peaks.forEach((peak, i) => {
    if (peak.tr > simTimeLimit) return; // ignore visual overflow

    const px = padding + (peak.tr / simTimeLimit) * (width - 2 * padding);
    const py = (height - padding) - (peak.height / 200) * (height - 2 * padding);

    // Peak identity line label
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(px));
    line.setAttribute("y1", String(py - 4));
    line.setAttribute("x2", String(px));
    line.setAttribute("y2", String(py - 18));
    line.setAttribute("stroke", "#f1f5f9");
    line.setAttribute("stroke-dasharray", "1,2");
    svg.appendChild(line);

    // Peak index badge box
    const badgeBg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    badgeBg.setAttribute("x", String(px - 7));
    badgeBg.setAttribute("y", String(py - 30));
    badgeBg.setAttribute("width", "14");
    badgeBg.setAttribute("height", "13");
    badgeBg.setAttribute("rx", "3");
    badgeBg.setAttribute("fill", "#0284c7");
    svg.appendChild(badgeBg);

    const badgeText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    badgeText.setAttribute("x", String(px));
    badgeText.setAttribute("y", String(py - 20));
    badgeText.setAttribute("fill", "#ffffff");
    badgeText.setAttribute("font-size", "9px");
    badgeText.setAttribute("font-weight", "bold");
    badgeText.setAttribute("text-anchor", "middle");
    badgeText.textContent = String(i + 1);
    svg.appendChild(badgeText);
  });
}

if (typeof window !== 'undefined') {
  (window as any).renderSimulationCanvas = renderSimulationCanvas;
}
