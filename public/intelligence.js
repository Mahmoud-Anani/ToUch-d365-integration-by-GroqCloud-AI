/* Enterprise Manufacturing Intelligence Center (vanilla JS, no framework).
 * Mounted by public/app.js via window.TouchIntelligence.mount(...).
 * All figures come from /api/intelligence/* and carry ERP provenance.
 */
(() => {
  'use strict';

  const L = {
    en: {
      kicker: 'ENTERPRISE INTELLIGENCE · LIVE D365 ERP',
      subtitle: 'Metadata-validated ERP reads · deterministic optimization · evidence-cited answers',
      refresh: 'Refresh data',
      loading: 'Loading live ERP intelligence…',
      failed: 'Could not load intelligence data.',
      forbidden: 'This capability requires analyst access or higher.',
      requiredRole: 'Requires analyst role',
      noData: 'No data available for this view.',
      tab_executive: 'Executive',
      tab_manufacturing: 'Manufacturing',
      tab_or: 'Operations Research',
      tab_predictive: 'Predictive',
      tab_leakage: 'Leakage',
      tab_assistants: 'Assistants',
      tab_cross: 'Cross-Department',
      tab_reports: 'Reports',
      or_overview: 'Overview',
      or_scheduling: 'C1 Scheduling',
      or_inventory: 'C2 Inventory',
      or_procurement: 'C3 Procurement',
      or_workforce: 'C4 Workforce',
      or_financial: 'C5 Financial',
      or_scenario: 'C6 Scenario Lab',
      or_history: 'C7 Run History',
      kpis: 'Executive KPI indicators',
      feed: 'Intelligence feed',
      trends: 'Monthly production trends',
      recommendations: 'Prioritized recommendations',
      assumptions: 'Assumptions & limitations',
      topLeakage: 'Top leakage signals',
      orders: 'Production orders',
      material: 'Material consumption vs BOM',
      inventoryFacts: 'Inventory facts',
      suppliers: 'Supplier performance',
      resources: 'Resource utilization',
      costs: 'Production cost facts',
      entityStatus: 'ERP entity completeness',
      objective: 'Objective',
      constraints: 'Constraints',
      solver: 'Solver',
      status: 'Status',
      assumptionsModel: 'Model assumptions',
      run: 'Run optimization',
      parameters: 'Parameters',
      serviceLevel: 'Service level (0.80–0.99)',
      orderingCost: 'Ordering cost',
      carryingRate: 'Carrying rate',
      hoursPerDay: 'Capacity hours/day',
      horizonDays: 'Horizon days',
      priorityRule: 'Priority rule',
      targetUtilization: 'Target utilization %',
      priceWeight: 'Price weight',
      deliveryWeight: 'Delivery weight',
      qualityWeight: 'Quality weight',
      leadTimeWeight: 'Lead time weight',
      maxVendorShare: 'Max vendor share',
      demandChange: 'Demand change %',
      leadTimeChange: 'Lead time change %',
      scrapChange: 'Scrap change %',
      capacityChange: 'Capacity change %',
      priceChange: 'Price change %',
      baseline: 'Baseline',
      simulated: 'Simulated',
      delta: 'Delta',
      sensitivity: 'Sensitivity tornado',
      gantt: 'Capacity-constrained Gantt',
      scheduleMetrics: 'Schedule performance',
      policies: 'Inventory policies (EOQ / ROP / SS / ABC-XYZ)',
      scorecard: 'Supplier weighted scorecard',
      allocation: 'Bounded supplier allocation',
      capacity: 'Daily resource capacity',
      variances: 'Cost variance decomposition',
      margins: 'Product margins',
      workingCapital: 'Working capital exposure',
      historyEntries: 'Recorded optimization runs',
      compareRuns: 'Compare two run IDs',
      exposure: 'Total indicative exposure',
      observed: 'Observed impact',
      estimated: 'Estimated impact',
      byRule: 'Findings by rule',
      findings: 'Leakage findings',
      formula: 'Formula',
      evidence: 'Source evidence',
      recommendation: 'Recommendation',
      forecasts: 'Holdout-selected forecasts',
      anomalies: 'Robust-z anomaly signals',
      delayRisk: 'Open order delay risk',
      modelQuality: 'Model quality & calibration',
      askRoles: 'Departmental AI assistants (evidence-grounded)',
      question: 'Ask a question in English or Arabic…',
      send: 'Get evidence-based answer',
      routedTools: 'Routed tools',
      citations: 'ERP citations',
      answer: 'Answer',
      nodes: 'Department health',
      edges: 'Quantified dependencies',
      correlations: 'Observed correlations',
      ripples: 'Cross-department ripple effects',
      reportCategory: 'Report category',
      from: 'From date',
      to: 'To date',
      search: 'Search',
      sortBy: 'Sort by',
      sortDir: 'Direction',
      applyFilters: 'Apply filters',
      exportXlsx: 'Export Excel',
      exportPdf: 'Export PDF',
      comparison: 'Period comparison',
      rows: 'rows',
      drilldown: 'Record details',
      close: 'Close',
      freshness: 'Freshness',
      complete: 'complete',
      partial: 'partial',
      period: 'Period',
      none: 'none',
    },
    ar: {
      kicker: 'ذكاء المؤسسات · بيانات D365 المباشرة',
      subtitle: 'قراءات ERP موثّقة بالبيانات الوصفية · تحسين حتمي · إجابات مدعومة بالمصادر',
      refresh: 'تحديث البيانات',
      loading: 'جارٍ تحميل ذكاء ERP المباشر…',
      failed: 'تعذر تحميل بيانات الذكاء.',
      forbidden: 'تتطلب هذه الميزة صلاحية محلل على الأقل.',
      requiredRole: 'تتطلب صلاحية محلل',
      noData: 'لا توجد بيانات متاحة لهذا العرض.',
      tab_executive: 'الإدارة التنفيذية',
      tab_manufacturing: 'التصنيع',
      tab_or: 'بحث العمليات',
      tab_predictive: 'التنبؤ',
      tab_leakage: 'التسرب المالي',
      tab_assistants: 'المساعدون',
      tab_cross: 'التكامل بين الأقسام',
      tab_reports: 'التقارير',
      or_overview: 'نظرة عامة',
      or_scheduling: 'ج1 الجدولة',
      or_inventory: 'ج2 المخزون',
      or_procurement: 'ج3 المشتريات',
      or_workforce: 'ج4 القوى العاملة',
      or_financial: 'ج5 المالية',
      or_scenario: 'ج6 مختبر السيناريوهات',
      or_history: 'ج7 سجل التشغيل',
      kpis: 'مؤشرات الأداء التنفيذية',
      feed: 'تغذية الرؤى',
      trends: 'اتجاهات الإنتاج الشهرية',
      recommendations: 'التوصيات ذات الأولوية',
      assumptions: 'الافتراضات والقيود',
      topLeakage: 'أبرز إشارات التسرب',
      orders: 'أوامر الإنتاج',
      material: 'استهلاك المواد مقابل قوائم المواد القياسية',
      inventoryFacts: 'حقائق المخزون',
      suppliers: 'أداء الموردين',
      resources: 'استغلال الموارد',
      costs: 'حقائق تكاليف الإنتاج',
      entityStatus: 'اكتمال كيانات ERP',
      objective: 'دالة الهدف',
      constraints: 'القيود',
      solver: 'الحلّال',
      status: 'الحالة',
      assumptionsModel: 'افتراضات النموذج',
      run: 'تشغيل التحسين',
      parameters: 'المعاملات',
      serviceLevel: 'مستوى الخدمة (0.80–0.99)',
      orderingCost: 'تكلفة الطلب',
      carryingRate: 'معدل التخزين',
      hoursPerDay: 'ساعات الطاقة يومياً',
      horizonDays: 'أفق التخطيط بالأيام',
      priorityRule: 'قاعدة الأولوية',
      targetUtilization: 'الاستغلال المستهدف %',
      priceWeight: 'وزن السعر',
      deliveryWeight: 'وزن التسليم',
      qualityWeight: 'وزن الجودة',
      leadTimeWeight: 'وزن زمن التوريد',
      maxVendorShare: 'أقصى حصة لمورد',
      demandChange: 'تغير الطلب %',
      leadTimeChange: 'تغير زمن التوريد %',
      scrapChange: 'تغير الهدر %',
      capacityChange: 'تغير الطاقة %',
      priceChange: 'تغير السعر %',
      baseline: 'الأساس',
      simulated: 'المحاكى',
      delta: 'الفارق',
      sensitivity: 'تحسس المعاملات',
      gantt: 'مخطط جانت مقيد بالطاقة',
      scheduleMetrics: 'أداء الجدولة',
      policies: 'سياسات المخزون (EOQ / ROP / SS / ABC-XYZ)',
      scorecard: 'تقييم الموردين المرجّح',
      allocation: 'توزيع الطلبات المقيد',
      capacity: 'الطاقة اليومية للموارد',
      variances: 'تحليل انحرافات التكلفة',
      margins: 'هوامش المنتجات',
      workingCapital: 'التعرض برأس المال العامل',
      historyEntries: 'تشغيلات التحسين المسجلة',
      compareRuns: 'مقارنة معرّفي تشغيل',
      exposure: 'إجمالي التعرض التقديري',
      observed: 'الأثر المرصود',
      estimated: 'الأثر التقديري',
      byRule: 'النتائج حسب القاعدة',
      findings: 'نتائج التسرب المالي',
      formula: 'المعادلة',
      evidence: 'مصادر البيانات',
      recommendation: 'التوصية',
      forecasts: 'التنبؤات المختارة بالتحقق',
      anomalies: 'إشارات الشذوذ',
      delayRisk: 'مخاطر تأخير الأوامر المفتوحة',
      modelQuality: 'جودة النموذج والمعايرة',
      askRoles: 'مساعدو الأقسام (إجابات مدعومة بالأدلة)',
      question: 'اطرح سؤالاً بالعربية أو الإنجليزية…',
      send: 'احصل على إجابة مدعومة بالمصادر',
      routedTools: 'الأدوات المستخدمة',
      citations: 'استشهادات ERP',
      answer: 'الإجابة',
      nodes: 'صحة الأقسام',
      edges: 'الاعتماديات الكمية',
      correlations: 'الارتباطات المرصودة',
      ripples: 'التأثيرات المتسلسلة بين الأقسام',
      reportCategory: 'فئة التقرير',
      from: 'من تاريخ',
      to: 'إلى تاريخ',
      search: 'بحث',
      sortBy: 'ترتيب حسب',
      sortDir: 'الاتجاه',
      applyFilters: 'تطبيق الفلاتر',
      exportXlsx: 'تصدير Excel',
      exportPdf: 'تصدير PDF',
      comparison: 'مقارنة الفترات',
      rows: 'صف',
      drilldown: 'تفاصيل السجل',
      close: 'إغلاق',
      freshness: 'الحداثة',
      complete: 'مكتمل',
      partial: 'جزئي',
      period: 'الفترة',
      none: 'لا يوجد',
    },
  };

  const SECTIONS = ['executive', 'manufacturing', 'or', 'predictive', 'leakage', 'assistants', 'cross', 'reports'];
  const OR_TABS = ['overview', 'scheduling', 'inventory', 'procurement', 'workforce', 'financial', 'scenario', 'history'];
  const CATEGORIES = ['production_orders', 'material_consumption', 'inventory', 'suppliers', 'resources', 'cost_variances', 'leakage', 'kpis'];

  const state = {
    mounted: false,
    lang: 'en',
    role: 'viewer',
    t: (k) => k,
    toast: () => undefined,
    section: 'executive',
    orTab: 'overview',
    assistantRole: 'executive',
    assistantAnswer: null,
    orParams: {
      inventory: { serviceLevel: 0.95, carryingRate: 0.2, orderingCost: 250 },
      scheduling: { hoursPerDay: 8, horizonDays: 120, rule: 'edd' },
      workforce: { hoursPerDay: 8, targetUtilizationPct: 85 },
      procurement: { priceWeight: 35, deliveryWeight: 30, qualityWeight: 15, leadTimeWeight: 20, maxVendorShare: 0.6 },
      scenario: { demandChangePct: 0, leadTimeChangePct: 0, scrapChangePct: 0, capacityChangePct: 0, priceChangePct: 0 },
    },
    reportFilters: { category: 'production_orders', from: '', to: '', search: '', sortBy: '', sortDir: 'desc', limit: 100 },
    historyCompare: { left: '', right: '' },
    data: {},
    loading: false,
    error: null,
    detail: null,
  };

  let shell = null;

  const esc = (v) => String(v === null || v === undefined ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const label = (key) => L[state.lang][key] || L.en[key] || key;
  const isAr = () => state.lang === 'ar';

  function fmt(v, digits = 2) {
    if (v === null || v === undefined || !Number.isFinite(Number(v))) return isAr() ? 'غير متاح' : 'n/a';
    return new Intl.NumberFormat(isAr() ? 'ar-EG' : 'en-US', {
      maximumFractionDigits: digits,
    }).format(Number(v));
  }

  function boolText(v) {
    return v ? (isAr() ? 'نعم' : 'Yes') : (isAr() ? 'لا' : 'No');
  }

  async function api(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'X-Data-Source': localStorage.getItem('d365.dataSource') === 'staging' ? 'staging' : 'live', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) },
      ...options,
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
    });
    const text = await res.text();
    let payload = null;
    try { payload = text ? JSON.parse(text) : null; } catch { payload = null; }
    if (!res.ok) {
      const err = new Error((payload && payload.error && payload.error.message) || label('failed'));
      err.status = res.status;
      throw err;
    }
    return payload;
  }

  function qs(obj) {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(obj || {})) {
      if (v !== undefined && v !== null && String(v) !== '') p.set(k, String(v));
    }
    const s = p.toString();
    return s ? `?${s}` : '';
  }

  function pill(text, tone = '') {
    return `<span class="intel-pill ${esc(tone)}">${esc(text)}</span>`;
  }

  function statCard(title, value, unit, extra, detail) {
    return `<button type="button" class="intel-stat" ${detail ? `data-action="detail" data-detail="${esc(JSON.stringify(detail))}"` : ''}>
      <span class="intel-stat-label">${esc(title)}</span>
      <span class="intel-stat-value">${esc(value)}</span>
      ${unit ? `<span class="intel-stat-unit">${esc(unit)}</span>` : ''}
      ${extra ? `<span class="intel-stat-meta">${esc(extra)}</span>` : ''}
    </button>`;
  }

  function card(title, note, body) {
    return `<section class="intel-card"><header><h3>${esc(title)}</h3>${note ? `<span class="intel-card-note">${esc(note)}</span>` : ''}</header>${body}</section>`;
  }

  function table(rows, columns, options = {}) {
    if (!Array.isArray(rows) || !rows.length) return `<div class="intel-empty">${esc(label('noData'))}</div>`;
    const cols = columns || Object.keys(rows[0]).slice(0, 10).map((key) => ({ key, label: key }));
    const head = cols.map((c) => `<th class="${c.sortable ? 'sortable' : ''} ${c.numeric ? 'num' : ''}"
      ${c.sortable ? `data-action="sort" data-sort-key="${esc(c.key)}"` : ''}>${esc(c.label)}${c.sortable && state.reportFilters.sortBy === c.key ? (state.reportFilters.sortDir === 'asc' ? ' ▲' : ' ▼') : ''}</th>`).join('');
    const body = rows.map((r, i) => `<tr class="${options.clickable ? 'clickable' : ''}" ${options.clickable ? `data-action="row" data-row-index="${i}"` : ''}>
      ${cols.map((c) => {
        const v = r[c.key];
        const text = typeof v === 'number' ? fmt(v, c.digits ?? 2) : (v === null || v === undefined ? '—' : boolText(v));
        return `<td class="${c.numeric || typeof v === 'number' ? 'num' : ''} ${c.mono ? 'mono' : ''}">${esc(text)}</td>`;
      }).join('')}
    </tr>`).join('');
    return `<div class="intel-table-wrap"><table class="intel-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  function list(items, render) {
    if (!Array.isArray(items) || !items.length) return `<div class="intel-empty">${esc(label('noData'))}</div>`;
    return `<ul class="intel-list">${items.map((item) => `<li>${render(item)}</li>`).join('')}</ul>`;
  }

  function runMeta(run) {
    if (!run) return '';
    return `<div class="intel-run-meta">
      ${pill(`${label('solver')}: ${run.solver || '—'}`)}
      ${pill(`${label('status')}: ${run.status || '—'}`, run.status === 'optimal' || run.status === 'feasible' ? 'ok' : 'warn')}
      ${run.objective ? pill(`${label('objective')}: ${run.objective}`) : ''}
      ${run.dataQuality ? pill(`${run.dataQuality.entityCount} ERP entities`, run.dataQuality.complete ? 'ok' : 'warn') : ''}
    </div>
    ${run.constraints && run.constraints.length ? `<details><summary>${esc(label('constraints'))} (${run.constraints.length})</summary>${list(run.constraints, (c) => esc(c))}</details>` : ''}
    ${run.assumptions && run.assumptions.length ? `<details><summary>${esc(label('assumptionsModel'))} (${run.assumptions.length})</summary>${list(run.assumptions, (a) => `<strong>${esc(a.parameter)} = ${esc(a.value)}</strong> <small>${esc(a.basis)}</small><br>${esc(a.rationale)}`)}</details>` : ''}`;
  }

  function recommendations(recs) {
    if (!recs || !recs.length) return '';
    return list(recs.slice(0, 12), (r) => `<strong>${esc(r.title)}</strong> ${esc(r.detail)}
      ${r.formula ? `<div class="intel-formula">${esc(r.formula)}</div>` : ''}
      <small>${esc(label('evidence'))}: ${esc((r.evidence || []).map((e) => `${e.entitySet}.${e.field}`).join(' · '))}</small>`);
  }

  function chartSvg(points, valueKey, forecastKey) {
    const vals = points.map((p) => p[valueKey]).filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v))).map(Number);
    if (vals.length < 2) return `<div class="intel-empty">${esc(label('noData'))}</div>`;
    const all = points.map((p) => [p[valueKey], p[forecastKey]]).flat().filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v))).map(Number);
    const min = Math.min(...all);
    const max = Math.max(...all) || 1;
    const w = 760;
    const h = 200;
    const pad = 24;
    const x = (i) => pad + (i * (w - pad * 2)) / Math.max(1, points.length - 1);
    const y = (v) => h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2);
    const line = (key, color, dash = '') => {
      let d = '';
      let started = false;
      points.forEach((p, i) => {
        const v = p[key];
        if (v === null || v === undefined || !Number.isFinite(Number(v))) { started = false; return; }
        d += `${started ? ' L' : ' M'}${x(i).toFixed(1)} ${y(Number(v)).toFixed(1)}`;
        started = true;
      });
      return d ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''} />` : '';
    };
    const dots = points.map((p, i) => {
      const v = p[valueKey];
      if (v === null || v === undefined) return '';
      return `<circle cx="${x(i).toFixed(1)}" cy="${y(Number(v)).toFixed(1)}" r="3" fill="#c84e41"><title>${esc(p.period)}: ${esc(fmt(v))}</title></circle>`;
    }).join('');
    return `<div class="intel-chart"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label('trends'))}">
      <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="var(--border-strong)" />
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${h - pad}" stroke="var(--border-strong)" />
      ${line(valueKey, 'var(--brand-secondary)')}
      ${forecastKey ? line(forecastKey, '#c84e41', '5 4') : ''}
      ${dots}
      <text x="${pad}" y="14" font-size="10" fill="var(--muted)">${esc(fmt(max, 0))}</text>
      <text x="${pad}" y="${h - 4}" font-size="10" fill="var(--muted)">${esc(fmt(min, 0))}</text>
    </svg></div>`;
  }

  function gantt(result) {
    const lanes = (result.gantt && result.gantt.lanes) || [];
    if (!lanes.length) return `<div class="intel-empty">${esc(label('noData'))}</div>`;
    const maxDay = Math.max(1, ...lanes.flatMap((l) => l.tasks.map((t) => Math.max(t.endDay, t.baselineEndDay))));
    return `<div class="intel-gantt">${lanes.slice(0, 24).map((lane) => `<div class="intel-gantt-lane">
      <span class="intel-gantt-label" title="${esc(lane.resourceName)}">${esc(lane.resourceName)} · ${fmt(lane.utilizationPct, 1)}%</span>
      <div class="intel-gantt-track">${lane.tasks.slice(0, 30).map((task) => {
        const left = (task.startDay / maxDay) * 100;
        const width = Math.max(1.2, ((task.endDay - task.startDay) / maxDay) * 100);
        return `<div class="intel-gantt-bar ${task.tardinessDays > 0 ? 'late' : ''}"
          style="inset-inline-start:${left.toFixed(2)}%;width:${width.toFixed(2)}%"
          title="${esc(`${task.orderNumber} · ${task.itemNumber} · days ${task.startDay}-${task.endDay} · tardiness ${task.tardinessDays}`)}"
          data-action="detail" data-detail="${esc(JSON.stringify(task))}">${esc(task.orderNumber)}</div>`;
      }).join('')}</div>
    </div>`).join('')}</div>`;
  }

  function freshnessBar(data) {
    const f = data && (data.freshness || data);
    if (!f) return '';
    const count = f.entityStatus ? f.entityStatus.length : (f.entityCount ?? 0);
    const complete = f.entityStatus ? f.entityStatus.filter((x) => x.complete).length : count;
    return pill(`${label('freshness')}: ${esc(f.lastUpdate || f.generatedAt || '')} · ${esc(complete)}/${esc(count)} ${esc(label('complete'))}`, f.stale ? 'warn' : 'ok');
  }

  // --- Section renderers ---------------------------------------------------

  function renderExecutive(data) {
    if (!data) return '';
    const kpis = data.kpis || [];
    const cards = kpis.map((k) => statCard(k.name, k.value === null ? '—' : fmt(k.value), k.unit,
      `${k.category} · ${k.complete ? label('complete') : label('partial')}`,
      { title: k.name, formula: k.formula, sourceEntities: k.sourceEntities, period: k.period, status: k.status, detail: k.detail }));
    const trends = data.monthlyTrends || [];
    const trendRows = trends.map((m) => ({ ...m, point: m.month }));
    return `<div class="intel-section">
      ${card(label('kpis'), `${label('period')}: ${data.period ? `${data.period.from} → ${data.period.to}` : ''}`, `<div class="intel-grid">${cards.join('')}</div>`)}
      <div class="intel-grid two">
        ${card(label('trends'), `${trends.length} ${label('rows')}`, chartSvg(trendRows, 'deliveredQty') + table(trends.slice(-12), [
          { key: 'month', label: 'Month' }, { key: 'deliveredQty', label: 'Delivered', numeric: true },
          { key: 'actualCost', label: 'Actual cost', numeric: true }, { key: 'orders', label: 'Orders', numeric: true },
        ]))}
        ${card(label('feed'), '', list(data.intelligenceFeed || [], (item) => `<strong>${esc(item.title || item.type || '')}</strong><br>${esc(item.message || item.detail || '')}`))}
      </div>
      <div class="intel-grid two">
        ${card(label('topLeakage'), '', list(data.topLeakage || [], (f) => `<strong>${esc(f.severity.toUpperCase())} · ${esc(f.title)}</strong> ${esc(f.affectedId)} — ${esc(fmt(f.estimatedImpact))}<br><small>${esc(f.explanation)}</small>`))}
        ${card(label('recommendations'), '', recommendations(data.topRecommendations))}
      </div>
      ${card(label('assumptions'), '', list(data.assumptions || [], (a) => esc(typeof a === 'string' ? a : `${a.parameter}: ${a.rationale}`)))}
    </div>`;
  }

  function renderManufacturing(data) {
    if (!data) return '';
    return `<div class="intel-section">
      <div class="intel-grid">
        ${statCard('Production orders', data.orders.length, 'orders')}
        ${statCard('Material lines', data.materialConsumption.length, 'BOM/actual pairs')}
        ${statCard('Inventory items', data.inventory.length, 'items')}
        ${statCard('Suppliers', data.suppliers.length, 'vendors')}
        ${statCard('Resources', data.resources.length, 'resources')}
        ${statCard('Cost transactions', data.costs.length, 'lines')}
      </div>
      ${card(label('orders'), '', table(data.orders, [
        { key: 'orderNumber', label: 'Order' }, { key: 'itemNumber', label: 'Item' }, { key: 'status', label: 'Status' },
        { key: 'scheduledQty', label: 'Scheduled', numeric: true }, { key: 'deliveredQty', label: 'Delivered', numeric: true },
        { key: 'completionPct', label: 'Completion %', numeric: true }, { key: 'delayDays', label: 'Delay days', numeric: true },
        { key: 'scrapRatePct', label: 'Scrap %', numeric: true }, { key: 'costVariance', label: 'Cost variance', numeric: true },
      ]))}
      ${card(label('material'), '', table(data.materialConsumption, [
        { key: 'orderNumber', label: 'Order' }, { key: 'itemNumber', label: 'Item' },
        { key: 'plannedQty', label: 'Planned', numeric: true }, { key: 'actualQty', label: 'Actual', numeric: true },
        { key: 'variancePct', label: 'Variance %', numeric: true }, { key: 'unitCost', label: 'Unit cost', numeric: true },
        { key: 'excessCost', label: 'Excess cost', numeric: true },
      ]))}
      <div class="intel-grid two">
        ${card(label('suppliers'), '', table(data.suppliers, [
          { key: 'vendorAccount', label: 'Vendor' }, { key: 'vendorName', label: 'Name' },
          { key: 'orderValue', label: 'Order value', numeric: true }, { key: 'onTimePct', label: 'On-time %', numeric: true },
          { key: 'priceVarianceValue', label: 'PPV', numeric: true }, { key: 'avgLeadDays', label: 'Lead days', numeric: true },
        ]))}
        ${card(label('resources'), '', table(data.resources, [
          { key: 'resourceId', label: 'Resource' }, { key: 'resourceName', label: 'Name' },
          { key: 'jobCount', label: 'Jobs', numeric: true }, { key: 'scheduledHours', label: 'Hours', numeric: true },
          { key: 'utilizationPct', label: 'Utilization %', numeric: true },
        ]))}
      </div>
      ${card(label('entityStatus'), '', table(Object.values(data.entityStatus || {}), [
        { key: 'entitySet', label: 'Entity set' }, { key: 'rows', label: 'Rows', numeric: true },
        { key: 'complete', label: 'Complete' }, { key: 'error', label: 'Error' },
      ]))}
    </div>`;
  }

  function orParamsForm(tab) {
    const p = state.orParams[tab] || {};
    const field = (key, lbl, type = 'number', step = 'any', extra = '') =>
      `<label>${esc(lbl)}<input type="${type}" step="${step}" data-param="${esc(key)}" value="${esc(p[key])}" ${extra}></label>`;
    if (tab === 'inventory') return field('serviceLevel', label('serviceLevel'), 'number', '0.01') + field('orderingCost', label('orderingCost')) + field('carryingRate', label('carryingRate'), 'number', '0.01');
    if (tab === 'scheduling') return field('hoursPerDay', label('hoursPerDay')) + field('horizonDays', label('horizonDays'), 'number', '1') + `<label>${esc(label('priorityRule'))}<select data-param="rule">${['edd', 'spt', 'critical_ratio', 'wspt', 'fcfs'].map((r) => `<option value="${r}" ${p.rule === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>`;
    if (tab === 'workforce') return field('hoursPerDay', label('hoursPerDay')) + field('targetUtilizationPct', label('targetUtilization'), 'number', '1');
    if (tab === 'procurement') return ['priceWeight', 'deliveryWeight', 'qualityWeight', 'leadTimeWeight', 'maxVendorShare'].map((k) => field(k, label(k))).join('');
    if (tab === 'scenario') return ['demandChange', 'leadTimeChange', 'scrapChange', 'capacityChange', 'priceChange'].map((k, i) => field(['demandChangePct', 'leadTimeChangePct', 'scrapChangePct', 'capacityChangePct', 'priceChangePct'][i], label(k), 'number', '1')).join('');
    return '';
  }

  function renderOr(data) {
    const tab = state.orTab;
    const analyst = state.role !== 'viewer';
    const tabs = `<div class="intel-subtabs" role="tablist">${OR_TABS.map((t) =>
      `<button type="button" class="intel-tab" role="tab" aria-selected="${t === tab}" data-action="or-tab" data-tab="${t}">${esc(label(`or_${t}`))}</button>`).join('')}</div>`;
    if (!analyst && tab !== 'overview' && tab !== 'history') {
      return `<div class="intel-section">${tabs}<div class="intel-error">${esc(label('forbidden'))}</div></div>`;
    }
    if (data && data.error) return `<div class="intel-section">${tabs}<div class="intel-error">${esc(data.error)}</div></div>`;
    if (!data) return `<div class="intel-section">${tabs}<div class="intel-loading">${esc(label('loading'))}</div></div>`;
    const controls = analyst && !['overview', 'history'].includes(tab)
      ? `<form class="intel-controls" id="or-params-form">${orParamsForm(tab)}<button class="intel-btn primary" type="submit">${esc(label('run'))}</button></form>` : '';

    if (tab === 'overview') {
      const s = data.summary || {};
      const stats = Object.entries(s).flatMap(([mod, sum]) => Object.entries(sum || {})
        .filter(([, v]) => typeof v === 'number' || typeof v === 'string')
        .map(([k, v]) => statCard(`${mod}.${k}`, typeof v === 'number' ? fmt(v) : String(v))));
      return `<div class="intel-section">${tabs}${card(label('or_overview'), '', `<div class="intel-grid">${stats.join('')}</div>`)}</div>`;
    }
    if (tab === 'history') {
      const entries = (data.entries || []);
      const compareForm = entries.length >= 2 ? `<form class="intel-controls" id="history-compare-form">
        <label>${esc(isAr() ? 'تشغيل أ' : 'Run A')}<select name="left">${entries.map((e) => `<option value="${esc(e.id)}" ${e.id === state.historyCompare.left ? 'selected' : ''}>${esc(`${e.module} · ${e.generatedAt} · ${e.id.slice(0, 8)}`)}</option>`).join('')}</select></label>
        <label>${esc(isAr() ? 'تشغيل ب' : 'Run B')}<select name="right">${entries.map((e) => `<option value="${esc(e.id)}" ${e.id === state.historyCompare.right ? 'selected' : ''}>${esc(`${e.module} · ${e.generatedAt} · ${e.id.slice(0, 8)}`)}</option>`).join('')}</select></label>
        <button class="intel-btn" type="submit">${esc(isAr() ? 'مقارنة التشغيلات' : 'Compare runs')}</button>
      </form>` : '';
      const comparison = data.left && data.right
        ? card(label('compareRuns'), `${data.left.module} → ${data.right.module}`, `<div class="intel-grid">${Object.entries(data.deltas || {}).map(([k, v]) => statCard(k, fmt(v), `${label('delta')} (B - A)`)).join('')}</div>`)
        : '';
      return `<div class="intel-section">${tabs}${card(label('historyEntries'), '', compareForm + comparison + table(entries, [
        { key: 'generatedAt', label: 'Generated' }, { key: 'module', label: 'Module' },
        { key: 'solver', label: 'Solver' }, { key: 'status', label: 'Status' },
        { key: 'score', label: 'Score', numeric: true }, { key: 'username', label: 'User' },
        { key: 'recommendationCount', label: 'Recommendations', numeric: true },
      ]))}</div>`;
    }
    let body = '';
    if (tab === 'scheduling') {
      const m = data.metrics || {};
      body = `${runMeta(data)}
        <div class="intel-grid">${Object.entries(m).map(([k, v]) => statCard(k, fmt(v), typeof v === 'number' ? '' : '')).join('')}</div>
        ${card(label('gantt'), `${(data.gantt && data.gantt.tasks || []).length} tasks`, gantt(data))}
        ${card(label('recommendations'), '', recommendations(data.recommendations))}`;
    } else if (tab === 'inventory') {
      body = `${runMeta(data)} ${card(label('policies'), '', table(data.policies, [
        { key: 'itemNumber', label: 'Item' }, { key: 'abcXyz', label: 'ABC-XYZ' }, { key: 'onHandQty', label: 'On hand', numeric: true },
        { key: 'avgDailyDemand', label: 'Daily demand', numeric: true }, { key: 'leadTimeDays', label: 'Lead days', numeric: true },
        { key: 'eoq', label: 'EOQ', numeric: true }, { key: 'safetyStock', label: 'Safety stock', numeric: true },
        { key: 'reorderPoint', label: 'ROP', numeric: true }, { key: 'recommendedOrderQty', label: 'Order qty', numeric: true },
        { key: 'stockoutRiskPct', label: 'Stockout risk %', numeric: true }, { key: 'turnover', label: 'Turnover', numeric: true },
        { key: 'excessValue', label: 'Excess value', numeric: true }, { key: 'status', label: 'Status' },
      ]))} ${card(label('recommendations'), '', recommendations(data.recommendations))}`;
    } else if (tab === 'procurement') {
      body = `${runMeta(data)} ${card(label('scorecard'), '', table(data.supplierScores, [
        { key: 'vendorAccount', label: 'Vendor' }, { key: 'vendorName', label: 'Name' },
        { key: 'compositeScore', label: 'Score', numeric: true }, { key: 'onTimePct', label: 'On-time %', numeric: true },
        { key: 'priceVariancePct', label: 'PPV %', numeric: true }, { key: 'avgLeadDays', label: 'Lead days', numeric: true },
        { key: 'riskFlags', label: 'Risk flags' },
      ]))}
      ${data.allocation ? card(label('allocation'), data.allocation.method, table(data.allocation.lines, [
        { key: 'vendorName', label: 'Vendor' }, { key: 'qty', label: 'Qty', numeric: true },
        { key: 'sharePct', label: 'Share %', numeric: true }, { key: 'estimatedUnitCost', label: 'Unit cost', numeric: true },
        { key: 'estimatedTotalCost', label: 'Total cost', numeric: true }, { key: 'score', label: 'Score', numeric: true },
      ])) : ''}
      ${card(label('recommendations'), '', recommendations(data.recommendations))}`;
    } else if (tab === 'workforce') {
      body = `${runMeta(data)} ${card(label('capacity'), '', table(data.resources, [
        { key: 'resourceId', label: 'Resource' }, { key: 'resourceName', label: 'Name' },
        { key: 'jobCount', label: 'Jobs', numeric: true }, { key: 'scheduledHours', label: 'Scheduled h', numeric: true },
        { key: 'capacityHours', label: 'Capacity h', numeric: true }, { key: 'utilizationPct', label: 'Utilization %', numeric: true },
        { key: 'overloadHours', label: 'Overload h', numeric: true }, { key: 'status', label: 'Status' },
      ]))} ${card(label('recommendations'), '', recommendations(data.recommendations))}`;
    } else if (tab === 'financial') {
      body = `${runMeta(data)} ${card(label('workingCapital'), '', `<div class="intel-grid">${Object.entries(data.workingCapital || {}).map(([k, v]) => statCard(k, fmt(v), 'ERP currency')).join('')}</div>`)}
        ${card(label('variances'), '', table(data.variances, [
          { key: 'orderNumber', label: 'Order' }, { key: 'estimatedMaterialCost', label: 'Est. material', numeric: true },
          { key: 'actualMaterialCost', label: 'Act. material', numeric: true }, { key: 'estimatedLaborCost', label: 'Est. labor', numeric: true },
          { key: 'actualLaborCost', label: 'Act. labor', numeric: true }, { key: 'totalVariance', label: 'Variance', numeric: true },
          { key: 'classification', label: 'Class' },
        ]))}
        ${card(label('margins'), '', table(data.productMargins, [
          { key: 'itemNumber', label: 'Item' }, { key: 'salesRevenue', label: 'Revenue', numeric: true },
          { key: 'productionCost', label: 'Production cost', numeric: true }, { key: 'grossMargin', label: 'Gross margin', numeric: true },
          { key: 'marginPct', label: 'Margin %', numeric: true },
        ]))}`;
    } else if (tab === 'scenario') {
      body = `${runMeta(data)}
        ${card(isAr() ? 'أثر السيناريو' : 'Scenario impact', '', `<div class="intel-grid">${Object.keys(data.baseline || {}).map((k) =>
          statCard(k, `${fmt(data.baseline[k])} → ${fmt(data.simulated[k])}`, `${label('delta')}: ${fmt(data.deltas[k])}`)).join('')}</div>`)}
        ${card(label('sensitivity'), '', table(data.sensitivity, [
          { key: 'parameter', label: 'Parameter' }, { key: 'changePct', label: 'Change %', numeric: true },
          { key: 'metric', label: 'Metric' }, { key: 'baseline', label: 'Baseline', numeric: true },
          { key: 'simulated', label: 'Simulated', numeric: true }, { key: 'delta', label: 'Delta', numeric: true },
        ]))}`;
    }
    return `<div class="intel-section">${tabs}${controls}${body}</div>`;
  }

  function renderPredictive(data) {
    if (!data) return '';
    const first = (data.forecasts || [])[0];
    return `<div class="intel-section">
      ${card(label('modelQuality'), '', `<div class="intel-grid">
        ${statCard('Closed-order calibration sample', data.modelQuality.closedOrdersCalibrationSample, 'orders')}
        ${statCard('Observed late rate', data.modelQuality.observedLateRatePct, '%')}
      </div><p class="intel-card-note">${esc(data.modelQuality.methodologyNote)}</p>`)}
      ${card(label('forecasts'), first ? `${first.method} · ${first.samples} samples` : '',
        (first ? `<div class="intel-formula">${esc(first.label)} · holdout MAPE ${esc(fmt(first.accuracy.mapePct))}% · MAE ${esc(fmt(first.accuracy.mae))}</div>${chartSvg(first.points, 'actual', 'forecast')}${table(first.points.slice(-12), [
          { key: 'period', label: 'Period' }, { key: 'actual', label: 'Actual', numeric: true },
          { key: 'fitted', label: 'Fitted', numeric: true }, { key: 'forecast', label: 'Forecast', numeric: true },
          { key: 'lower95', label: 'Lower 95%', numeric: true }, { key: 'upper95', label: 'Upper 95%', numeric: true },
        ])}` : `<div class="intel-empty">${esc(label('noData'))}</div>`))}
      <div class="intel-grid two">
        ${card(label('anomalies'), `${(data.anomalies || []).length}`, list(data.anomalies || [], (a) => `<strong>${esc(a.severity.toUpperCase())} · ${esc(a.category)}</strong> ${esc(a.recordKey)} (z=${fmt(a.robustZScore)})<br>${esc(a.explanation)}`))}
        ${card(label('delayRisk'), '', table(data.delayPredictions || [], [
          { key: 'orderNumber', label: 'Order' }, { key: 'itemNumber', label: 'Item' },
          { key: 'remainingQty', label: 'Remaining', numeric: true },
          { key: 'riskScore', label: 'Risk score', numeric: true }, { key: 'riskBand', label: 'Band' },
          { key: 'drivers', label: 'Drivers' },
        ]))}
      </div>
    </div>`;
  }

  function renderLeakage(data) {
    if (!data) return '';
    return `<div class="intel-section">
      <div class="intel-grid">
        ${statCard(label('exposure'), fmt(data.totalEstimatedExposure), 'ERP currency', `${(data.findings || []).length} findings`)}
        ${statCard(label('observed'), fmt(data.observedImpact), 'ERP currency')}
        ${statCard(label('estimated'), fmt(data.estimatedImpact), 'ERP currency')}
      </div>
      ${card(label('byRule'), '', table(Object.entries(data.byRule || {}).map(([rule, v]) => ({ rule, ...v })), [
        { key: 'rule', label: 'Rule' }, { key: 'count', label: 'Findings', numeric: true }, { key: 'impact', label: 'Impact', numeric: true },
      ]))}
      ${card(label('findings'), '', table(data.findings || [], [
        { key: 'severity', label: 'Severity' }, { key: 'title', label: 'Finding' },
        { key: 'affectedType', label: 'Type' }, { key: 'affectedId', label: 'Affected ID' },
        { key: 'estimatedImpact', label: 'Impact', numeric: true }, { key: 'impactBasis', label: 'Basis' },
        { key: 'formula', label: 'Formula' }, { key: 'explanation', label: 'Explanation' },
      ], { clickable: true }))}
      ${card(label('assumptions'), '', `<p class="intel-card-note">${esc(data.methodology)}</p>`)}
    </div>`;
  }

  function renderAssistants(data) {
    const defs = (data && data.assistants) || [];
    const answer = state.assistantAnswer;
    return `<div class="intel-section">
      ${card(label('askRoles'), `${defs.length} roles`, `<div class="intel-assistant-grid">${defs.map((a) =>
        `<button type="button" class="intel-assistant-card" aria-pressed="${a.role === state.assistantRole}" data-action="assistant-role" data-role="${esc(a.role)}">
          <strong>${esc(isAr() ? a.titleAr : a.titleEn)}</strong>
          <small>${esc(isAr() ? a.scopeAr : a.scopeEn)}</small>
          <small>${esc(a.tools.join(' · '))}</small>
        </button>`).join('')}</div>`)}
      ${card(isAr() ? 'اسأل المساعد' : 'Ask the selected assistant', '', `<form class="intel-controls" id="assistant-form">
        <textarea name="question" maxlength="1000" placeholder="${esc(label('question'))}" required></textarea>
        <button class="intel-btn primary" type="submit">${esc(label('send'))}</button>
      </form>
      ${answer ? `<div class="intel-answer"><strong>${esc(label('answer'))}</strong>\n${esc(answer.answer)}
        ${answer.bullets && answer.bullets.length ? list(answer.bullets, (b) => esc(b)) : ''}
        <div class="intel-formula">${esc(label('routedTools'))}: ${esc(answer.routedTools.join(', '))}${answer.kpis && answer.kpis.length ? `\n${esc(answer.kpis.map((k) => `${k.name}=${fmt(k.value)} ${k.unit}`).join(' | '))}` : ''}</div>
        ${answer.citations && answer.citations.length ? `<details><summary>${esc(label('citations'))} (${answer.citations.length})</summary>${list(answer.citations, (c) => `<strong>${esc(c.entitySet)}.${esc(c.field)}</strong> · ${esc(c.metric)} = ${esc(c.value)}`)}</details>` : ''}
        <details><summary>${esc(label('assumptions'))}</summary>${list(answer.limitations || [], (l) => esc(l))}</details>
      </div>` : ''}`)}
    </div>`;
  }

  function renderCross(data) {
    if (!data) return '';
    return `<div class="intel-section">
      ${card(label('nodes'), '', `<div class="intel-nodes">${(data.nodes || []).map((n) =>
        `<div class="intel-node ${esc(n.status)}"><strong>${esc(n.label)}</strong>
          <span class="intel-stat-value">${esc(fmt(n.metric))}</span>
          <small>${esc(n.unit)}</small><br><small>${esc(n.evidence.join(', '))}</small></div>`).join('')}</div>`)}
      ${card(label('edges'), '', table(data.edges || [], [
        { key: 'from', label: 'From' }, { key: 'to', label: 'To' }, { key: 'relation', label: 'Relation' },
        { key: 'strength', label: 'Strength', numeric: true }, { key: 'direction', label: 'Direction' },
        { key: 'quantifiedEffect', label: 'Quantified effect' },
      ]))}
      <div class="intel-grid two">
        ${card(label('correlations'), '', table(data.correlations || [], [
          { key: 'left', label: 'Left' }, { key: 'right', label: 'Right' },
          { key: 'pearsonR', label: 'Pearson r', numeric: true }, { key: 'sampleSize', label: 'n', numeric: true },
          { key: 'interpretation', label: 'Interpretation' },
        ]))}
        ${card(label('ripples'), '', list(data.ripples || [], (r) => `<strong>${esc(r.severity.toUpperCase())} · ${esc(r.trigger)}</strong>
          <div class="intel-chain">${r.chain.map((c) => `<span>${esc(c)}</span>`).join(' → ')}</div>
          <p>${esc(r.impact)}</p><small>${esc(r.evidence.join(', '))}</small>`))}
      </div>
    </div>`;
  }

  function renderReports(data) {
    const f = state.reportFilters;
    const filters = `<form class="intel-controls" id="report-filters">
      <label>${esc(label('reportCategory'))}<select name="category">${CATEGORIES.map((c) =>
        `<option value="${c}" ${c === f.category ? 'selected' : ''}>${c.replace(/_/g, ' ')}</option>`).join('')}</select></label>
      <label>${esc(label('from'))}<input type="date" name="from" value="${esc(f.from)}"></label>
      <label>${esc(label('to'))}<input type="date" name="to" value="${esc(f.to)}"></label>
      <label>${esc(isAr() ? 'مقارنة من' : 'Compare from')}<input type="date" name="compareFrom" value="${esc(f.compareFrom || '')}"></label>
      <label>${esc(isAr() ? 'مقارنة إلى' : 'Compare to')}<input type="date" name="compareTo" value="${esc(f.compareTo || '')}"></label>
      <label>${esc(label('search'))}<input type="search" name="search" value="${esc(f.search)}" maxlength="100"></label>
      <label>${esc(label('sortBy'))}<select name="sortBy"><option value="">${esc(label('none'))}</option>${(data ? data.columns : []).map((c) =>
        `<option value="${esc(c.key)}" ${c.key === f.sortBy ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select></label>
      <label>${esc(label('sortDir'))}<select name="sortDir"><option value="desc" ${f.sortDir === 'desc' ? 'selected' : ''}>desc</option><option value="asc" ${f.sortDir === 'asc' ? 'selected' : ''}>asc</option></select></label>
      <button class="intel-btn primary" type="submit">${esc(label('applyFilters'))}</button>
      ${state.role !== 'viewer' ? `<a class="intel-btn" href="/api/intelligence/reports/export${esc(qs({ ...f, format: 'xlsx' }))}">${esc(label('exportXlsx'))}</a>
        <a class="intel-btn" href="/api/intelligence/reports/export${esc(qs({ ...f, format: 'pdf' }))}">${esc(label('exportPdf'))}</a>` : ''}
    </form>`;
    if (!data) return `<div class="intel-section">${filters}<div class="intel-loading">${esc(label('loading'))}</div></div>`;
    const cols = data.columns.map((c) => ({ ...c, sortable: true, numeric: c.type === 'number' }));
    return `<div class="intel-section">
      ${filters}
      ${data.comparison && data.comparison.applied ? card(label('comparison'), data.comparison.metric, `<div class="intel-grid">
        ${statCard('Current', fmt(data.comparison.currentValue), data.comparison.metric)}
        ${statCard('Previous', fmt(data.comparison.previousValue), data.comparison.metric)}
        ${statCard('Delta', fmt(data.comparison.delta), `${fmt(data.comparison.deltaPct)}%`)}
      </div>`) : ''}
      ${card(`${data.category} (${data.totalRows} ${label('rows')})`, `${data.period.from} → ${data.period.to}`,
        table(data.rows, cols, { clickable: true }) + `<p class="intel-card-note">${esc(label('evidence'))}: ${esc(data.provenance.entitySets.join(', '))} · ${esc(data.provenance.formulas.join(' | '))}</p>`)}
    </div>`;
  }

  function renderShell() {
    if (!shell || !state.mounted) return;
    const header = `<div class="intel-header">
      <div><h2>${esc(state.t('view_intelligence_title'))}</h2><p>${esc(label('subtitle'))}</p></div>
      <div class="intel-meta">${freshnessBar(state.data.sources || state.data.executive)}
        ${state.role !== 'viewer' ? pill('analyst+', 'ok') : pill('viewer', '')}
        <button type="button" class="intel-btn" data-action="refresh">${esc(label('refresh'))}</button>
      </div>
    </div>
    <div class="intel-tabs" role="tablist">${SECTIONS.map((s) =>
      `<button type="button" class="intel-tab" role="tab" aria-selected="${s === state.section}" data-action="section" data-section="${s}">${esc(label(`tab_${s}`))}</button>`).join('')}</div>`;
    let body = '';
    if (state.loading) body = `<div class="intel-loading">${esc(label('loading'))}</div>`;
    else if (state.error) body = `<div class="intel-error">${esc(state.error)}</div>`;
    else if (state.section === 'executive') body = renderExecutive(state.data.executive);
    else if (state.section === 'manufacturing') body = renderManufacturing(state.data.manufacturing);
    else if (state.section === 'or') body = renderOr(state.data[`or_${state.orTab}`]);
    else if (state.section === 'predictive') body = renderPredictive(state.data.predictive);
    else if (state.section === 'leakage') body = renderLeakage(state.data.leakage);
    else if (state.section === 'assistants') body = renderAssistants(state.data.assistants);
    else if (state.section === 'cross') body = renderCross(state.data.cross);
    else if (state.section === 'reports') body = renderReports(state.data.reports);
    shell.innerHTML = header + body + (state.detail ? detailDialog(state.detail) : '');
  }

  function detailDialog(detail) {
    const entries = Object.entries(detail || {}).filter(([, v]) => typeof v !== 'object' || v === null);
    return `<div class="intel-detail" data-action="detail-close">
      <div class="intel-detail-panel" role="dialog" aria-modal="true" aria-label="${esc(label('drilldown'))}">
        <header><h3>${esc(detail.title || detail.orderNumber || detail.id || detail.name || detail.ruleId || label('drilldown'))}</h3>
          <button type="button" class="intel-btn" data-action="detail-close">${esc(label('close'))}</button></header>
        <div class="intel-detail-grid">${entries.map(([k, v]) => `<div><strong>${esc(k)}</strong>${esc(typeof v === 'number' ? fmt(v) : String(v ?? '—'))}</div>`).join('')}</div>
        ${detail.formula ? `<div class="intel-formula">${esc(label('formula'))}: ${esc(detail.formula)}</div>` : ''}
        ${detail.sourceEntities ? `<p class="intel-card-note">${esc(label('evidence'))}: ${esc(Array.isArray(detail.sourceEntities) ? detail.sourceEntities.join(', ') : detail.sourceEntities)}</p>` : ''}
        ${detail.explanation ? `<p>${esc(detail.explanation)}</p>` : ''}
        ${detail.recommendation ? `<p><strong>${esc(label('recommendation'))}:</strong> ${esc(detail.recommendation)}</p>` : ''}
        ${detail.evidence ? `<div class="intel-formula">${esc(label('evidence'))}: ${esc(JSON.stringify(detail.evidence))}</div>` : ''}
      </div>
    </div>`;
  }

  // --- Data loading --------------------------------------------------------

  function endpointFor(section) {
    if (section === 'cross') return '/api/intelligence/cross-department';
    if (section === 'or') {
      const params = ['overview', 'history'].includes(state.orTab) ? {} : (state.orParams[state.orTab] || {});
      return `/api/intelligence/or/${state.orTab}${qs(params)}`;
    }
    return `/api/intelligence/${section}`;
  }

  async function loadSection(section = state.section, force = false) {
    state.section = section;
    state.loading = true;
    state.error = null;
    renderShell();
    const key = section === 'or' ? `or_${state.orTab}` : section;
    try {
      const url = endpointFor(section);
      const data = await api(`${url}${force ? `${url.includes('?') ? '&' : '?'}refresh=true` : ''}`);
      state.data[key] = data;
      if (section === 'assistants') {
        const cur = (data.assistants || []).find((a) => a.role === state.assistantRole);
        if (!cur) state.assistantRole = (data.assistants || [])[0]?.role || 'executive';
      }
      if (section === 'reports') state.data.sources = null;
      if (section === 'executive') state.data.sources = data.freshness;
      state.error = null;
    } catch (err) {
      state.error = err.status === 403 ? label('forbidden') : err.message || label('failed');
    } finally {
      state.loading = false;
      renderShell();
    }
  }

  async function loadReport() {
    const key = 'reports';
    state.loading = true;
    state.error = null;
    renderShell();
    try {
      state.data[key] = await api(`/api/intelligence/reports${qs(state.reportFilters)}`);
    } catch (err) {
      state.error = err.status === 403 ? label('forbidden') : err.message || label('failed');
    } finally {
      state.loading = false;
      renderShell();
    }
  }

  async function askAssistant(question) {
    try {
      state.loading = true;
      state.error = null;
      renderShell();
      state.assistantAnswer = await api(`/api/intelligence/assistants/${encodeURIComponent(state.assistantRole)}/ask`, {
        method: 'POST',
        body: { question, locale: state.lang },
      });
    } catch (err) {
      state.error = err.status === 403 ? label('forbidden') : err.message || label('failed');
    } finally {
      state.loading = false;
      renderShell();
    }
  }

  // --- Events --------------------------------------------------------------

  function bindEvents() {
    shell.addEventListener('click', (event) => {
      const el = event.target.closest('[data-action]');
      if (!el) return;
      const action = el.getAttribute('data-action');
      if (action === 'section') {
        void loadSection(el.getAttribute('data-section'), false);
      } else if (action === 'or-tab') {
        state.orTab = el.getAttribute('data-tab');
        void loadSection('or', false);
      } else if (action === 'refresh') {
        void loadSection(state.section, true);
      } else if (action === 'assistant-role') {
        state.assistantRole = el.getAttribute('data-role');
        state.assistantAnswer = null;
        renderShell();
      } else if (action === 'detail') {
        try { state.detail = JSON.parse(el.getAttribute('data-detail')); renderShell(); } catch { /* ignore */ }
      } else if (action === 'detail-close') {
        if (el.classList.contains('intel-detail') && event.target !== el) return;
        state.detail = null;
        renderShell();
      } else if (action === 'sort') {
        const key = el.getAttribute('data-sort-key');
        state.reportFilters.sortBy = key;
        state.reportFilters.sortDir = state.reportFilters.sortBy === key && state.reportFilters.sortDir === 'desc' ? 'asc' : 'desc';
        void loadReport();
      } else if (action === 'row') {
        const data = state.data[state.section];
        const idx = Number(el.getAttribute('data-row-index'));
        const rows = data && (data.rows || data.findings || data.policies || data.supplierScores || data.variances || data.productMargins);
        const row = rows && rows[idx];
        if (row) { state.detail = { title: `${state.section.toUpperCase()} · ${label('drilldown')}`, ...row }; renderShell(); }
      }
    });

    shell.addEventListener('submit', (event) => {
      const form = event.target;
      if (form.id === 'or-params-form') {
        event.preventDefault();
        const params = state.orParams[state.orTab] || (state.orParams[state.orTab] = {});
        for (const input of form.querySelectorAll('[data-param]')) {
          const k = input.getAttribute('data-param');
          params[k] = input.type === 'number' ? Number(input.value) : input.value;
        }
        void loadSection('or', true);
      } else if (form.id === 'report-filters') {
        event.preventDefault();
        const fd = new FormData(form);
        state.reportFilters = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)]));
        void loadReport();
      } else if (form.id === 'history-compare-form') {
        event.preventDefault();
        const fd = new FormData(form);
        state.historyCompare = { left: String(fd.get('left') || ''), right: String(fd.get('right') || '') };
        void loadSection('or', false);
      } else if (form.id === 'assistant-form') {
        event.preventDefault();
        const q = String(new FormData(form).get('question') || '').trim();
        if (q.length >= 2) void askAssistant(q);
      }
    });
  }

  window.TouchIntelligence = {
    mount(options) {
      state.t = options.t || ((k) => k);
      state.toast = options.toast || (() => undefined);
      state.getLang = options.getLang || (() => 'en');
      state.getRole = options.getRole || (() => 'viewer');
      state.lang = state.getLang();
      state.role = state.getRole();
      shell = document.getElementById('intelligence-shell');
      if (!shell) return;
      if (!state.mounted) {
        bindEvents();
        state.mounted = true;
      }
      renderShell();
    },
    onLanguage(lang) {
      state.lang = lang;
      if (state.mounted) renderShell();
    },
    onView(view) {
      state.role = state.getRole ? state.getRole() : state.role;
      if (view === 'intelligence' && state.mounted && !state.data[state.section === 'or' ? `or_${state.orTab}` : state.section]) {
        void loadSection(state.section, false);
      }
    },
  };
})();
