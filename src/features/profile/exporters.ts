import { jsPDF } from 'jspdf';
import {
  computeDailyTotals,
  computeHdWeightChangeKg,
  computePdNetUfMl,
  formatFluid,
  formatWeight,
  getLocalDateKey,
  getOffsetDateKey,
  roundTo,
} from '../../store/calculations';
import { RenalEaseState } from '../../types';

declare global {
  interface Window {
    RenalEaseAndroid?: {
      saveBase64File: (filename: string, mimeType: string, base64Data: string) => void;
      setSystemBarTheme?: (mode: string) => void;
    };
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function triggerDownload(blob: Blob, filename: string): void {
  if (typeof window !== 'undefined' && window.RenalEaseAndroid?.saveBase64File) {
    blobToBase64(blob)
      .then((b64) => {
        window.RenalEaseAndroid?.saveBase64File(filename, blob.type || 'application/octet-stream', b64);
      })
      .catch(() => {
        // Fallback if base64 conversion fails
      });
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsvCell(value: unknown): string {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates a structured 1-page "Doctor Visit" summary PDF using jsPDF.
 */
export function exportDoctorVisitPdf(state: RenalEaseState): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const { profile, targets } = state;
  const { unitSystem, modality } = profile;
  const today = getLocalDateKey();
  const cutoff30 = getOffsetDateKey(-30);

  const left = 40;
  const right = 572;
  const contentWidth = right - left;
  let y = 44;

  const drawDivider = () => {
    doc.setDrawColor(180, 195, 205);
    doc.setLineWidth(0.75);
    doc.line(left, y, right, y);
    y += 12;
  };

  const sectionHeader = (title: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 76, 92);
    doc.text(title, left, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(25, 35, 45);
  };

  // Header Banner
  doc.setFillColor(15, 76, 92);
  doc.rect(left, y - 16, contentWidth, 42, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('RenalEase — 30-Day Doctor Visit Summary', left + 12, y + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Patient: ${profile.displayName || 'Not specified'}  |  Modality: ${
      modality === 'HD' ? 'Hemodialysis (HD)' : 'Peritoneal Dialysis (PD)'
    }  |  Generated: ${today}`,
    left + 12,
    y + 18
  );
  y += 38;

  // Disclaimer strip
  doc.setTextColor(80, 90, 100);
  doc.setFontSize(8);
  doc.text(
    'Personal tracking logbook summary maintained by patient. Not medical advice, diagnosis, or clinical order.',
    left,
    y
  );
  y += 14;
  drawDivider();

  // 1. Care-Team Targets & Access
  sectionHeader('1. Care-Team Targets & Access Info');
  const targetLine = [
    `Fluid: ${targets.dailyFluidMl !== null ? formatFluid(targets.dailyFluidMl, unitSystem) : 'Not set'}`,
    `Dry Weight: ${targets.dryWeightKg !== null ? formatWeight(targets.dryWeightKg, unitSystem) : 'Not set'}`,
    `Sodium: ${targets.sodiumMg !== null ? `${targets.sodiumMg} mg` : 'Not set'}`,
    `Potassium: ${targets.potassiumMg !== null ? `${targets.potassiumMg} mg` : 'Not set'}`,
    `Phos: ${targets.phosphorusMg !== null ? `${targets.phosphorusMg} mg` : 'Not set'}`,
    `Protein: ${targets.proteinG !== null ? `${targets.proteinG} g` : 'Not set'}`,
  ].join('   |   ');
  const wrappedTargets = doc.splitTextToSize(targetLine, contentWidth);
  doc.text(wrappedTargets, left, y);
  y += wrappedTargets.length * 12 + 2;

  if (profile.accessType || profile.allergies) {
    const infoLine = `Access: ${profile.accessType || 'Not listed'}   |   Allergies: ${
      profile.allergies || 'None listed'
    }`;
    const wrappedInfo = doc.splitTextToSize(infoLine, contentWidth);
    doc.text(wrappedInfo, left, y);
    y += wrappedInfo.length * 12 + 4;
  } else {
    y += 4;
  }
  drawDivider();

  // 2. 30-Day Fluid & Nutrition Averages
  sectionHeader('2. 30-Day Fluid & Nutrient Averages');
  const fluidDates = new Set<string>();
  state.fluidLogs.forEach((f) => {
    if (f.date >= cutoff30) fluidDates.add(f.date);
  });
  state.foodLogs.forEach((f) => {
    if (f.date >= cutoff30) fluidDates.add(f.date);
  });

  if (fluidDates.size === 0) {
    doc.text('No fluid or food entries logged in the past 30 days.', left, y);
    y += 16;
  } else {
    let sumFluidMl = 0;
    let sumNa = 0;
    let sumK = 0;
    let sumP = 0;
    let sumPro = 0;
    let foodDays = 0;

    fluidDates.forEach((dk) => {
      const t = computeDailyTotals(state.fluidLogs, state.foodLogs, dk);
      sumFluidMl += t.totalFluidMl;
      if (t.sodiumMg > 0 || t.potassiumMg > 0 || t.phosphorusMg > 0 || t.proteinG > 0) {
        foodDays += 1;
        sumNa += t.sodiumMg;
        sumK += t.potassiumMg;
        sumP += t.phosphorusMg;
        sumPro += t.proteinG;
      }
    });

    const avgFluidMl = sumFluidMl / fluidDates.size;
    doc.text(
      `Days with fluid logs: ${fluidDates.size}   |   Average Daily Fluid: ${formatFluid(
        avgFluidMl,
        unitSystem
      )}`,
      left,
      y
    );
    y += 13;

    if (foodDays > 0) {
      doc.text(
        `Days with food logs: ${foodDays}   |   Avg Na: ${Math.round(
          sumNa / foodDays
        )} mg   |   Avg K+: ${Math.round(sumK / foodDays)} mg   |   Avg Phos: ${Math.round(
          sumP / foodDays
        )} mg   |   Avg Protein: ${roundTo(sumPro / foodDays, 1)} g`,
        left,
        y
      );
      y += 14;
    }
  }
  drawDivider();

  // 3. 30-Day Dialysis Sessions, Weight Swings, BP, & Symptoms
  sectionHeader(`3. 30-Day ${modality} Sessions, Weight, BP & Symptoms`);
  const sessions30 = state.dialysisSessions
    .filter((s) => s.modality === modality && s.date >= cutoff30)
    .sort((a, b) => b.date.localeCompare(a.date));

  if (sessions30.length === 0) {
    doc.text(`No ${modality} sessions logged in the past 30 days.`, left, y);
    y += 16;
  } else {
    const preSysArr = sessions30
      .map((s) => s.preSystolic)
      .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
    const preDiaArr = sessions30
      .map((s) => s.preDiastolic)
      .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
    const postSysArr = sessions30
      .map((s) => s.postSystolic)
      .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
    const postDiaArr = sessions30
      .map((s) => s.postDiastolic)
      .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));

    const avg = (arr: number[]) =>
      arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null;

    const avgPreSys = avg(preSysArr);
    const avgPreDia = avg(preDiaArr);
    const avgPostSys = avg(postSysArr);
    const avgPostDia = avg(postDiaArr);

    let summaryParts = [`Sessions logged: ${sessions30.length}`];

    if (modality === 'HD') {
      const deltas = sessions30
        .map((s) => computeHdWeightChangeKg(s.preWeightKg, s.postWeightKg))
        .filter((d): d is number => d !== null);
      if (deltas.length > 0) {
        const avgDeltaKg = deltas.reduce((a, b) => a + b, 0) / deltas.length;
        summaryParts.push(`Avg Weight Swing: ${formatWeight(avgDeltaKg, unitSystem)}`);
      }
      if (avgPreSys !== null && avgPreDia !== null) {
        summaryParts.push(`Avg Pre-BP: ${avgPreSys}/${avgPreDia}`);
      }
      if (avgPostSys !== null && avgPostDia !== null) {
        summaryParts.push(`Avg Post-BP: ${avgPostSys}/${avgPostDia}`);
      }
    } else {
      const netUfs = sessions30
        .map((s) => s.netUfMl ?? computePdNetUfMl(s.fillVolumeMl, s.drainVolumeMl))
        .filter((n): n is number => n !== null);
      if (netUfs.length > 0) {
        const avgNetUf = netUfs.reduce((a, b) => a + b, 0) / netUfs.length;
        summaryParts.push(`Avg Net UF: ${formatFluid(avgNetUf, unitSystem)}`);
      }
      if (avgPreSys !== null && avgPreDia !== null) {
        summaryParts.push(`Avg BP: ${avgPreSys}/${avgPreDia}`);
      }
    }

    const summaryWrapped = doc.splitTextToSize(summaryParts.join('   |   '), contentWidth);
    doc.text(summaryWrapped, left, y);
    y += summaryWrapped.length * 12 + 4;

    // Symptom frequency summary
    const symptomCounts: Record<string, number> = {};
    sessions30.forEach((s) => {
      s.symptoms.forEach((sym) => {
        symptomCounts[sym] = (symptomCounts[sym] || 0) + 1;
      });
    });
    const symptomText = Object.entries(symptomCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k} (${v})`)
      .join(', ');
    if (symptomText) {
      const symWrapped = doc.splitTextToSize(`Reported symptoms: ${symptomText}`, contentWidth);
      doc.text(symWrapped, left, y);
      y += symWrapped.length * 12 + 4;
    }

    // Recent 6 sessions compact list
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('Recent Sessions (up to 6):', left, y);
    y += 11;
    doc.setFont('helvetica', 'normal');

    sessions30.slice(0, 6).forEach((s) => {
      let row = `${s.date}: `;
      if (s.modality === 'HD') {
        const preW = s.preWeightKg !== undefined ? formatWeight(s.preWeightKg, unitSystem) : '—';
        const postW = s.postWeightKg !== undefined ? formatWeight(s.postWeightKg, unitSystem) : '—';
        const uf = s.ufRemovedMl !== undefined ? formatFluid(s.ufRemovedMl, unitSystem) : '—';
        const bp =
          s.preSystolic !== undefined
            ? `BP ${s.preSystolic}/${s.preDiastolic ?? '-'} -> ${s.postSystolic ?? '-'}/${
                s.postDiastolic ?? '-'
              }`
            : 'BP —';
        row += `W ${preW} -> ${postW} | UF ${uf} | ${bp} | ${s.symptoms.join(', ')}`;
      } else {
        const netUf = s.netUfMl ?? computePdNetUfMl(s.fillVolumeMl, s.drainVolumeMl);
        row += `${s.exchangeTime ?? ''} ${s.solutionStrength ?? ''} | Net UF ${
          netUf !== null ? formatFluid(netUf, unitSystem) : '—'
        } | Effluent: ${s.effluentClarity ?? '—'} | ${s.symptoms.join(', ')}`;
      }
      const rowLines = doc.splitTextToSize(row, contentWidth);
      doc.text(rowLines, left, y);
      y += rowLines.length * 11;
    });
    y += 4;
  }
  drawDivider();

  // 4. Latest Lab Results
  sectionHeader('4. Latest Monthly Labs');
  const latestLab = state.labEntries.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!latestLab) {
    doc.text('No lab reports logged yet.', left, y);
    y += 14;
  } else {
    const labItems: string[] = [`Date: ${latestLab.date}`];
    if (latestLab.potassium !== null) labItems.push(`K+: ${latestLab.potassium} mEq/L`);
    if (latestLab.phosphorus !== null) labItems.push(`Phos: ${latestLab.phosphorus} mg/dL`);
    if (latestLab.albumin !== null) labItems.push(`Albumin: ${latestLab.albumin} g/dL`);
    if (latestLab.hemoglobin !== null) labItems.push(`Hgb: ${latestLab.hemoglobin} g/dL`);
    if (latestLab.egfr !== null) labItems.push(`eGFR: ${latestLab.egfr}`);
    if (latestLab.pth !== null) labItems.push(`PTH: ${latestLab.pth} pg/mL`);
    if (latestLab.ktv !== null) labItems.push(`Kt/V: ${latestLab.ktv}`);

    const labWrapped = doc.splitTextToSize(labItems.join('   |   '), contentWidth);
    doc.text(labWrapped, left, y);
    y += labWrapped.length * 12 + 4;
  }
  drawDivider();

  // 5. Current Medication List
  sectionHeader(`5. Logged Medications (${state.medications.length})`);
  if (state.medications.length === 0) {
    doc.text('No medications entered yet.', left, y);
  } else {
    state.medications.slice(0, 8).forEach((m) => {
      if (y > 745) return;
      const line = `• ${m.name} — ${m.dosage} (${m.schedule})${
        m.holdOnDialysisDay ? ' [Check dialysis-day hold]' : ''
      }`;
      const wrapped = doc.splitTextToSize(line, contentWidth);
      doc.text(wrapped, left, y);
      y += wrapped.length * 11;
    });
  }

  const filename = `RenalEase-Doctor-Visit-Summary-${today}.pdf`;
  if (typeof window !== 'undefined' && window.RenalEaseAndroid?.saveBase64File) {
    triggerDownload(doc.output('blob'), filename);
    return;
  }
  doc.save(filename);
}

export function exportLogsCsv(state: RenalEaseState): void {
  const today = getLocalDateKey();
  const rows: string[][] = [
    ['RecordType', 'Date', 'TitleOrModality', 'PrimaryMetric', 'SecondaryMetric', 'Details'],
  ];

  state.fluidLogs.forEach((f) => {
    rows.push(['Fluid', f.date, f.label, `${f.amountMl} mL`, '', f.timestamp]);
  });

  state.foodLogs.forEach((f) => {
    rows.push([
      'Food',
      f.date,
      f.name,
      `Na:${Math.round(f.sodiumMg * f.servings)}mg K:${Math.round(f.potassiumMg * f.servings)}mg`,
      `P:${Math.round(f.phosphorusMg * f.servings)}mg Pro:${roundTo(f.proteinG * f.servings, 1)}g`,
      `${f.servings}x ${f.servingLabel} (Fluid:${Math.round(f.fluidMl * f.servings)}mL)`,
    ]);
  });

  state.dialysisSessions.forEach((s) => {
    const primary =
      s.modality === 'HD'
        ? `Pre:${s.preWeightKg ?? ''}kg Post:${s.postWeightKg ?? ''}kg UF:${s.ufRemovedMl ?? ''}mL`
        : `Strength:${s.solutionStrength ?? ''} Fill:${s.fillVolumeMl ?? ''}mL Drain:${s.drainVolumeMl ?? ''}mL NetUF:${s.netUfMl ?? ''}mL`;
    const secondary = `BP:${s.preSystolic ?? ''}/${s.preDiastolic ?? ''} PostBP:${s.postSystolic ?? ''}/${s.postDiastolic ?? ''}`;
    rows.push([
      'Dialysis',
      s.date,
      s.modality,
      primary,
      secondary,
      `Symptoms:${s.symptoms.join(';')} Notes:${s.notes}`,
    ]);
  });

  state.labEntries.forEach((l) => {
    rows.push([
      'Lab',
      l.date,
      'Monthly Panel',
      `K:${l.potassium ?? ''} P:${l.phosphorus ?? ''} Alb:${l.albumin ?? ''}`,
      `Hgb:${l.hemoglobin ?? ''} eGFR:${l.egfr ?? ''} PTH:${l.pth ?? ''} Kt/V:${l.ktv ?? ''}`,
      l.notes,
    ]);
  });

  const csvContent = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `RenalEase-Export-${today}.csv`);
}

export function exportJsonBackup(state: RenalEaseState): void {
  const today = getLocalDateKey();
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `RenalEase-Backup-${today}.json`);
}
