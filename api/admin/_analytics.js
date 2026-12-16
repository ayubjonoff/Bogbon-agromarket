// ============================================================================
// 8-BOSQICH: HISOBOTLAR ARXIVI (SECTION = "archive" & ACTION = "log_export")
// ============================================================================

const SECTION_LABELS_UZ = {
  overview: "Umumiy tahlil",
  sales: "Savdo tahlili",
  products: "Mahsulotlar tahlili",
  customers: "Mijozlar tahlili",
  inventory: "Ombor hisobotlari",
  full_report: "Yig‘ma hisobot (Barchasi)",
  archive: "Hisobotlar arxivi",
};

const PRESET_LABELS_UZ = {
  today: "Bugun",
  "7d": "Oxirgi 7 kun",
  "30d": "Oxirgi 30 kun",
  "90d": "Oxirgi 90 kun",
  year: "Joriy yil",
  custom: "Maxsus oraliq",
};

function formatTashkentDateTime(input) {
  if (!input) return "—";
  const ms = input instanceof Date ? input.getTime() : Date.parse(String(input));
  if (!Number.isFinite(ms)) return String(input);
  const shifted = new Date(ms + TASHKENT_OFFSET_MS);
  const iso = shifted.toISOString(); // YYYY-MM-DDTHH:mm:ss.sssZ
  const [y, m, d] = iso.slice(0, 10).split("-");
  const hm = iso.slice(11, 16);
  return `${d}.${m}.${y} ${hm}`;
}

function parseJsonSafe(val) {
  if (!val) return {};
  if (typeof val === "object") return val;
  try {
    const parsed = JSON.parse(String(val));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function recordAnalyticsExport({ req, adminUser, body = {} }) {
  const section = ALLOWED_SECTIONS.has(String(body.section || ""))
    ? String(body.section)
    : "overview";
  const format = String(body.format || "XLSX").toUpperCase() === "CSV" ? "CSV" : "XLSX";
  const preset = ALLOWED_PRESETS.has(String(body.preset || ""))
    ? String(body.preset)
    : "30d";
  const granularity = ALLOWED_GRANULARITIES.has(String(body.granularity || ""))
    ? String(body.granularity)
    : "daily";

  const dateFrom = isValidCalendarDate(body.dateFrom) ? String(body.dateFrom) : "";
  const dateTo = isValidCalendarDate(body.dateTo) ? String(body.dateTo) : "";
  const fileName = String(body.fileName || `Bogbon_${section}_${dateTo || "hisobot"}.${format.toLowerCase()}`)
    .trim()
    .slice(0, 160);
  const rowsCount = Math.max(Number(body.rowsCount || 0) || 0, 0);

  const actorName =
    adminUser?.full_name ||
    adminUser?.name ||
    adminUser?.email ||
    "Administrator";
  const actorEmail = adminUser?.email || "";

  const detailsPayload = {
    module: "analytics",
    section,
    sectionLabel: SECTION_LABELS_UZ[section] || section,
    format,
    preset,
    presetLabel: PRESET_LABELS_UZ[preset] || preset,
    granularity,
    dateFrom,
    dateTo,
    fileName,
    rowsCount,
    actorName,
    actorEmail,
  };

  if (typeof writeAuditLog === "function") {
    await writeAuditLog(req, {
      admin: adminUser,
      user_id: adminUser?.id || null,
      action: "analytics_export",
      entity_type: "analytics_report",
      entity_id: section,
      details: detailsPayload,
    });
  }

  return {
    ok: true,
    loggedAt: new Date().toISOString(),
    entry: {
      id: `tmp_${Date.now()}`,
      createdAt: new Date().toISOString(),
      createdAtFormatted: formatTashkentDateTime(new Date()),
      ...detailsPayload,
    },
  };
}

function buildArchivePayload({ range, auditLogs }) {
  const normalizedEntries = [];

  for (const row of auditLogs) {
    const actionNorm = norm(row.action || row.event_type || "");
    const meta = {
      ...parseJsonSafe(row.meta),
      ...parseJsonSafe(row.metadata),
      ...parseJsonSafe(row.payload),
      ...parseJsonSafe(row.details),
    };

    const isAnalyticsExport =
      actionNorm === "analytics_export" ||
      actionNorm === "export_report" ||
      actionNorm === "report_exported" ||
      (meta.module === "analytics" && Boolean(meta.section));

    if (!isAnalyticsExport) continue;

    const section = ALLOWED_SECTIONS.has(String(meta.section || ""))
      ? String(meta.section)
      : "overview";
    const format = String(meta.format || "XLSX").toUpperCase() === "CSV" ? "CSV" : "XLSX";
    const preset = ALLOWED_PRESETS.has(String(meta.preset || ""))
      ? String(meta.preset)
      : "30d";
    const granularity = ALLOWED_GRANULARITIES.has(String(meta.granularity || ""))
      ? String(meta.granularity)
      : "daily";

    const dateFrom = isValidCalendarDate(meta.dateFrom) ? String(meta.dateFrom) : "";
    const dateTo = isValidCalendarDate(meta.dateTo) ? String(meta.dateTo) : "";
    const createdAt = row.created_at || row.timestamp || null;
    const localDate = toTashkentDateStr(createdAt);

    const actorName = String(
      meta.actorName ||
        row.admin_name ||
        row.actor_name ||
        row.admin_email ||
        row.actor_email ||
        "Administrator"
    ).trim();

    const actorEmail = String(
      meta.actorEmail || row.admin_email || row.actor_email || ""
    ).trim();

    normalizedEntries.push({
      id: String(row.id ?? `${createdAt}_${section}_${normalizedEntries.length}`),
      createdAt,
      localDate,
      createdAtFormatted: formatTashkentDateTime(createdAt),
      section,
      sectionLabel: meta.sectionLabel || SECTION_LABELS_UZ[section] || section,
      format,
      preset,
      presetLabel: meta.presetLabel || PRESET_LABELS_UZ[preset] || preset,
      granularity,
      dateFrom,
      dateTo,
      periodLabel:
        dateFrom && dateTo
          ? `${formatShortUzDate(dateFrom)} — ${formatShortUzDate(dateTo)} (${dateFrom.slice(0, 4)})`
          : meta.presetLabel || PRESET_LABELS_UZ[preset] || "Tanlangan davr",
      fileName: String(
        meta.fileName || `Bogbon_${section}_${dateTo || localDate || "hisobot"}.${format.toLowerCase()}`
      ),
      rowsCount: Math.max(Number(meta.rowsCount || 0) || 0, 0),
      actorName,
      actorEmail,
    });
  }

  normalizedEntries.sort((a, b) => {
    const ta = Date.parse(a.createdAt || 0) || 0;
    const tb = Date.parse(b.createdAt || 0) || 0;
    return tb - ta;
  });

  const periodEntries = normalizedEntries.filter(
    (e) => e.localDate && e.localDate >= range.fromStr && e.localDate <= range.toStr
  );

  const bySectionMap = new Map();
  const uniqueAdmins = new Set();

  for (const item of normalizedEntries) {
    if (item.actorEmail || item.actorName) {
      uniqueAdmins.add(norm(item.actorEmail || item.actorName));
    }
    const prev = bySectionMap.get(item.section) || {
      section: item.section,
      sectionLabel: item.sectionLabel,
      count: 0,
      lastExportedAt: item.createdAtFormatted,
    };
    prev.count += 1;
    bySectionMap.set(item.section, prev);
  }

  const sectionBreakdown = Array.from(bySectionMap.values())
    .sort((a, b) => b.count - a.count)
    .map((s) => ({
      ...s,
      sharePercent:
        normalizedEntries.length > 0
          ? Math.round((s.count / normalizedEntries.length) * 1000) / 10
          : 0,
    }));

  const topSection = sectionBreakdown[0] || null;
  const latestEntry = normalizedEntries[0] || null;

  return {
    kpis: {
      totalExports: normalizedEntries.length,
      periodExports: periodEntries.length,
      latestReport: latestEntry
        ? {
            sectionLabel: latestEntry.sectionLabel,
            createdAtFormatted: latestEntry.createdAtFormatted,
            format: latestEntry.format,
          }
        : null,
      mostPopularSection: topSection
        ? {
            sectionLabel: topSection.sectionLabel,
            count: topSection.count,
            sharePercent: topSection.sharePercent,
          }
        : null,
      activeAdminsCount: uniqueAdmins.size,
    },
    sectionBreakdown,
    entries: normalizedEntries.slice(0, 250),
  };
}
