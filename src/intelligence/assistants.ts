import type { UserRole } from '../auth/users';
import type { ManufacturingFacts, KpiDefinition } from './metrics';
import type { InventoryResult } from './or/inventory';
import type { SchedulingResult } from './or/scheduling';
import type { ProcurementResult } from './or/procurement';
import type { WorkforceResult } from './or/workforce';
import type { FinancialResult } from './or/financial';
import type { PredictiveResult } from './predictive';
import type { LeakageDetectionResult } from './leakage';

export type AssistantRole =
  | 'executive'
  | 'production'
  | 'inventory'
  | 'procurement'
  | 'finance'
  | 'quality'
  | 'workforce'
  | 'sales'
  | 'operations';

export type AssistantTool =
  | 'executive_kpis'
  | 'production_schedule'
  | 'inventory_policies'
  | 'supplier_scorecard'
  | 'workforce_capacity'
  | 'financial_variances'
  | 'predictive_forecast'
  | 'leakage_findings'
  | 'period_comparison';

export interface AssistantDefinition {
  role: AssistantRole;
  titleEn: string;
  titleAr: string;
  scopeEn: string;
  scopeAr: string;
  tools: AssistantTool[];
  primaryKpis: string[];
  minRole: UserRole;
}

export interface AssistantCitation {
  entitySet: string;
  field: string;
  metric: string;
  value: string;
}

export interface AssistantAnswer {
  role: AssistantRole;
  question: string;
  locale: 'en' | 'ar';
  routedTools: AssistantTool[];
  answer: string;
  bullets: string[];
  citations: AssistantCitation[];
  kpis: Array<{ id: string; name: string; value: number | null; unit: string }>;
  limitations: string[];
  generatedAt: string;
}

export const ASSISTANTS: AssistantDefinition[] = [
  { role: 'executive', titleEn: 'Executive Intelligence', titleAr: 'ذكاء الإدارة التنفيذية', scopeEn: 'Cross-plant KPIs, risks and capital exposure', scopeAr: 'مؤشرات الأداء الشاملة والمخاطر ورأس المال', tools: ['executive_kpis', 'leakage_findings', 'predictive_forecast', 'period_comparison'], primaryKpis: ['production_completion', 'on_time_delivery', 'production_cost_variance', 'inventory_valuation', 'erp_coverage'], minRole: 'viewer' },
  { role: 'production', titleEn: 'Production Manager', titleAr: 'مدير الإنتاج', scopeEn: 'Scheduling, bottlenecks, delays and output', scopeAr: 'الجدولة والاختناقات والتأخير والإنتاج', tools: ['production_schedule', 'executive_kpis', 'predictive_forecast'], primaryKpis: ['production_completion', 'on_time_delivery', 'production_efficiency', 'production_delay_days'], minRole: 'viewer' },
  { role: 'inventory', titleEn: 'Inventory Planner', titleAr: 'مخطط المخزون', scopeEn: 'EOQ, ROP, safety stock, ABC/XYZ and excess stock', scopeAr: 'الكمية الاقتصادية ونقطة إعادة الطلب والمخزون الآمن وتصنيف ABC/XYZ', tools: ['inventory_policies', 'predictive_forecast', 'leakage_findings'], primaryKpis: ['inventory_valuation', 'inventory_turnover', 'material_consumption_variance'], minRole: 'viewer' },
  { role: 'procurement', titleEn: 'Procurement Lead', titleAr: 'مسؤول المشتريات', scopeEn: 'Supplier scorecards, price variance and allocation', scopeAr: 'تقييم الموردين وفروق الأسعار وتوزيع الطلبات', tools: ['supplier_scorecard', 'inventory_policies', 'leakage_findings'], primaryKpis: ['procurement_on_time', 'purchase_price_variance'], minRole: 'viewer' },
  { role: 'finance', titleEn: 'Financial Controller', titleAr: 'المراقب المالي', scopeEn: 'Cost variance, leakage and working capital', scopeAr: 'انحرافات التكلفة والتسرب المالي ورأس المال العامل', tools: ['financial_variances', 'leakage_findings', 'executive_kpis'], primaryKpis: ['production_cost_variance', 'material_excess_cost', 'inventory_valuation'], minRole: 'analyst' },
  { role: 'quality', titleEn: 'Quality Manager', titleAr: 'مدير الجودة', scopeEn: 'Scrap rates, error causes and supplier rejections', scopeAr: 'معدلات الهدر وأسباب الأخطاء ورفض الموردين', tools: ['leakage_findings', 'supplier_scorecard', 'predictive_forecast'], primaryKpis: ['scrap_rate', 'material_consumption_variance'], minRole: 'viewer' },
  { role: 'workforce', titleEn: 'Workforce Planner', titleAr: 'مخطط القوى العاملة', scopeEn: 'Resource capacity, utilization and bottlenecks', scopeAr: 'قدرة الموارد والاستغلال والاختناقات', tools: ['workforce_capacity', 'production_schedule'], primaryKpis: ['resource_utilization', 'production_efficiency'], minRole: 'viewer' },
  { role: 'sales', titleEn: 'Sales & Demand Analyst', titleAr: 'محلل المبيعات والطلب', scopeEn: 'Demand forecasts, product margins and fulfillment risk', scopeAr: 'توقعات الطلب وهوامش المنتجات ومخاطر الوفاء', tools: ['predictive_forecast', 'executive_kpis', 'financial_variances'], primaryKpis: ['on_time_delivery', 'production_completion'], minRole: 'viewer' },
  { role: 'operations', titleEn: 'Operations Research Analyst', titleAr: 'محلل بحث العمليات', scopeEn: 'All optimization models, scenarios and sensitivity', scopeAr: 'جميع نماذج التحسين والسيناريوهات والتحسس', tools: ['production_schedule', 'inventory_policies', 'supplier_scorecard', 'workforce_capacity', 'financial_variances', 'period_comparison'], primaryKpis: ['erp_coverage', 'production_completion', 'inventory_turnover'], minRole: 'analyst' },
];

export interface AssistantContext {
  facts: ManufacturingFacts;
  kpis: KpiDefinition[];
  schedule: SchedulingResult;
  inventory: InventoryResult;
  procurement: ProcurementResult;
  workforce: WorkforceResult;
  financial: FinancialResult;
  predictive: PredictiveResult;
  leakage: LeakageDetectionResult;
}

const INTENT_PATTERNS: Array<{ tool: AssistantTool; pattern: RegExp }> = [
  { tool: 'financial_variances', pattern: /cost|variance|margin|profit|finance|budget|تكلفة|انحراف|هامش|ربح|مالي/ },
  { tool: 'leakage_findings', pattern: /leak|waste|loss|scrap|anomal|overrun|تسرب|هدر|خسارة|شذوذ|تجاوز/ },
  { tool: 'supplier_scorecard', pattern: /supplier|vendor|purchase|procure|price|delivery|مورد|مشتريات|سعر|توريد/ },
  { tool: 'inventory_policies', pattern: /inventory|stock|eoq|rop|safety|abc|xyz|excess|shortage|مخزون|إعادة الطلب|آمن|نفاد/ },
  { tool: 'workforce_capacity', pattern: /capacity|resource|workforce|labor|overtime|bottleneck|طاقة|مورد بشري|عمالة|إضافي|اختناق/ },
  { tool: 'production_schedule', pattern: /schedul|plan|gantt|order|delay|late|progress|جدول|خطة|تأخير|أمر إنتاج|تقدم/ },
  { tool: 'predictive_forecast', pattern: /forecast|predict|trend|risk|توقع|تنبؤ|اتجاه|مخاطر/ },
  { tool: 'period_comparison', pattern: /compare|period|previous|trend|month|مقارنة|فترة|شهر|سابق/ },
  { tool: 'executive_kpis', pattern: /kpi|summary|overview|executive|performance|مؤشر|ملخص|أداء|تنفيذي/ },
];

const ROLE_RANK: Record<UserRole, number> = { viewer: 0, analyst: 1, admin: 2 };

export function findAssistant(role: string): AssistantDefinition | undefined {
  return ASSISTANTS.find((a) => a.role === role);
}

function fmt(value: number | null | undefined, unit: string, locale: 'en' | 'ar'): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return locale === 'ar' ? 'غير متاح' : 'unavailable';
  const formatted = new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 2 }).format(value);
  return unit === 'currency' ? `${formatted} (ERP currency)` : `${formatted} ${unit}`;
}

/** Deterministic, evidence-cited tool routing for the nine departmental assistants. */
export function answerAsAssistant(
  role: AssistantRole,
  question: string,
  userRole: UserRole,
  ctx: AssistantContext,
  locale: 'en' | 'ar' = 'en',
): AssistantAnswer {
  const def = findAssistant(role);
  if (!def) throw new Error('Unknown assistant role.');
  if (ROLE_RANK[userRole] < ROLE_RANK[def.minRole]) {
    return {
      role,
      question,
      locale,
      routedTools: [],
      answer: locale === 'ar'
        ? 'هذا المساعد يتطلب صلاحية محلل أو مسؤول على الأقل.'
        : 'This assistant requires at least analyst access.',
      bullets: [],
      citations: [],
      kpis: [],
      limitations: ['Role-based access control denied this assistant for the current user.'],
      generatedAt: new Date().toISOString(),
    };
  }
  const allowed = new Set<AssistantTool>(def.tools);
  const routed: AssistantTool[] = [];
  for (const intent of INTENT_PATTERNS) {
    if (intent.pattern.test(question) && allowed.has(intent.tool) && !routed.includes(intent.tool)) routed.push(intent.tool);
  }
  if (!routed.length) routed.push(...def.tools.slice(0, 2));

  const bullets: string[] = [];
  const citations: AssistantCitation[] = [];
  const kpiOf = (id: string) => ctx.kpis.find((k) => k.id === id);
  const cite = (entitySet: string, field: string, metric: string, value: unknown) => {
    citations.push({ entitySet, field, metric, value: String(value) });
  };

  for (const tool of routed) {
    switch (tool) {
      case 'executive_kpis': {
        for (const id of def.primaryKpis) {
          const k = kpiOf(id);
          if (k) cite(k.sourceEntities[0] ?? 'D365', k.formula, k.name, fmt(k.value, k.unit, locale));
        }
        bullets.push(locale === 'ar'
          ? `مؤشرات الأداء الرئيسية: ${def.primaryKpis.map((id) => { const k = kpiOf(id); return k ? `${k.name}=${fmt(k.value, k.unit, locale)}` : ''; }).filter(Boolean).join('، ')}.`
          : `Key KPIs: ${def.primaryKpis.map((id) => { const k = kpiOf(id); return k ? `${k.name} = ${fmt(k.value, k.unit, locale)}` : ''; }).filter(Boolean).join('; ')}.`);
        break;
      }
      case 'production_schedule': {
        const m = ctx.schedule.metrics;
        bullets.push(locale === 'ar'
          ? `الجدولة: ${m.ordersScheduled} مهمة، نسبة الالتزام بالمواعيد ${m.onTimePct}%، مجموع التأخير الموزون ${m.totalWeightedTardiness}، و${m.constraintViolations} مخالفة قيود.`
          : `Schedule: ${m.ordersScheduled} tasks, on-time ${m.onTimePct}%, weighted tardiness ${m.totalWeightedTardiness}, ${m.constraintViolations} constraint violation(s).`);
        cite('ProductionOrderHeaders', 'ScheduledStartDate,DeliveryDate', 'weightedTardiness', m.totalWeightedTardiness);
        cite('ProductionOrderRouteJobs', 'CalculatedJobDurationHours,OperationsResourceId', 'ordersScheduled', m.ordersScheduled);
        break;
      }
      case 'inventory_policies': {
        const s = ctx.inventory.summary;
        const top = [...ctx.inventory.policies].sort((a, b) => b.excessValue - a.excessValue).slice(0, 3);
        bullets.push(locale === 'ar'
          ? `المخزون: ${s.itemsAnalyzed} صنف، ${s.reorderNowCount} تتطلب إعادة طلب، ${s.stockoutRiskCount} بنسبة نفاد مرتفعة، قيمة فائض ${s.totalExcessValue}.`
          : `Inventory: ${s.itemsAnalyzed} items, ${s.reorderNowCount} reorder-now, ${s.stockoutRiskCount} at elevated stockout risk, excess value ${s.totalExcessValue}.`);
        bullets.push(...top.map((p) => `${p.itemNumber} (${p.abcXyz}): on-hand ${p.onHandQty}, ROP ${p.reorderPoint ?? 'n/a'}, EOQ ${p.eoq ?? 'n/a'}, excess ${p.excessValue}`));
        cite('InventorySitesOnHandV2', 'OnHandQuantity,AvailableOnHandQuantity', 'totalValuation', s.totalValuation);
        cite('ProdJournalBomCDREntities', 'ItemId,InventConsump,TransDate', 'itemsAnalyzed', s.itemsAnalyzed);
        break;
      }
      case 'supplier_scorecard': {
        const top = ctx.procurement.supplierScores.slice(0, 3);
        bullets.push(locale === 'ar'
          ? `الموردون: ${ctx.procurement.summary.suppliersScored} مورد، ${ctx.procurement.summary.highRiskSuppliers} بمخاطر، متوسط التقييم ${ctx.procurement.summary.averageScore}/100.`
          : `Suppliers: ${ctx.procurement.summary.suppliersScored} scored, ${ctx.procurement.summary.highRiskSuppliers} with risk flags, average score ${ctx.procurement.summary.averageScore}/100.`);
        bullets.push(...top.map((s) => `${s.vendorName || s.vendorAccount}: score ${s.compositeScore}, on-time ${s.onTimePct}%, PPV ${s.priceVariancePct}%`));
        cite('VendPackingSlipTransBiEntities', 'Qty,LineAmount_W,DeliveryDate', 'suppliersScored', ctx.procurement.summary.suppliersScored);
        break;
      }
      case 'workforce_capacity': {
        const s = ctx.workforce.summary;
        bullets.push(locale === 'ar'
          ? `الطاقة: ${s.resourcesAnalyzed} مورد، ${s.bottlenecks} اختناق، استغلال متوازن ${s.balancedUtilizationPct}%، ساعات إضافية محتملة ${s.totalOvertimeHours}.`
          : `Capacity: ${s.resourcesAnalyzed} resources, ${s.bottlenecks} bottlenecks, balanced utilization ${s.balancedUtilizationPct}%, overload ${s.totalOvertimeHours} hours.`);
        cite('ProductionOrderRouteJobs', 'OperationsResourceId,CalculatedJobDurationHours', 'balancedUtilizationPct', s.balancedUtilizationPct);
        break;
      }
      case 'financial_variances': {
        const s = ctx.financial.summary;
        bullets.push(locale === 'ar'
          ? `التكلفة: الفعلي ${s.totalActualCost} مقابل المقدر ${s.totalEstimatedCost} (انحراف ${s.totalVariance} أو ${s.variancePct}%)، ${s.overrunOrders} أوامر تجاوزت الميزانية، ${s.negativeMarginProducts} منتجات بهامش سالب.`
          : `Cost: actual ${s.totalActualCost} vs estimated ${s.totalEstimatedCost} (variance ${s.totalVariance}, ${s.variancePct}%); ${s.overrunOrders} overruns, ${s.negativeMarginProducts} negative-margin products.`);
        cite('ProdCalcTransBiEntities', 'CostAmount,RealCostAmount,CollectRefProdId', 'totalVariance', s.totalVariance);
        break;
      }
      case 'leakage_findings': {
        const top = ctx.leakage.findings.slice(0, 3);
        bullets.push(locale === 'ar'
          ? `التسرب المالي: ${ctx.leakage.findings.length} إشارة، إجمالي التعرض التقديري ${ctx.leakage.totalEstimatedExposure}.`
          : `Leakage: ${ctx.leakage.findings.length} findings, total indicative exposure ${ctx.leakage.totalEstimatedExposure}.`);
        bullets.push(...top.map((f) => `${f.severity.toUpperCase()} ${f.title} (${f.affectedId}): ${f.estimatedImpact}`));
        cite(top[0]?.evidence[0]?.entitySet ?? 'ProdCalcTransBiEntities', top[0]?.evidence[0]?.field ?? 'RealCostAmount', 'totalEstimatedExposure', ctx.leakage.totalEstimatedExposure);
        break;
      }
      case 'predictive_forecast': {
        const monthly = ctx.predictive.forecasts.find((f) => f.seriesId === 'monthly_production_output');
        if (monthly) {
          const next = monthly.points.filter((p) => p.forecast !== null).slice(0, 3);
          bullets.push(locale === 'ar'
            ? `التنبؤ (${monthly.method}): ${next.map((p) => `${p.period}: ${p.forecast} [${p.lower95}-${p.upper95}]`).join('، ')}؛ خطأ التحقق MAPE ${monthly.accuracy.mapePct ?? 'n/a'}%.`
            : `Forecast (${monthly.method}): ${next.map((p) => `${p.period}: ${p.forecast} [${p.lower95}-${p.upper95}]`).join('; ')}; holdout MAPE ${monthly.accuracy.mapePct ?? 'n/a'}%.`);
          cite('ProductionOrderHeaders', 'ScheduledQuantity,EndedDate', 'holdoutMapePct', monthly.accuracy.mapePct ?? 'n/a');
        }
        bullets.push(locale === 'ar'
          ? `مخاطر التأخير: ${ctx.predictive.delayPredictions.filter((p) => p.riskBand === 'high').length} أوامر مفتوحة عالية الخطورة؛ ${ctx.predictive.anomalies.length} شذوذ.`
          : `Delay risk: ${ctx.predictive.delayPredictions.filter((p) => p.riskBand === 'high').length} high-risk open orders; ${ctx.predictive.anomalies.length} anomalies.`);
        break;
      }
      case 'period_comparison': {
        const trends = ctx.facts.monthlyTrends;
        if (trends.length >= 2) {
          const prev = trends[trends.length - 2]!;
          const cur = trends[trends.length - 1]!;
          bullets.push(locale === 'ar'
            ? `مقارنة ${prev.month} بـ ${cur.month}: الإنتاج ${prev.deliveredQty} ← ${cur.deliveredQty}، التكلفة ${prev.actualCost} ← ${cur.actualCost}.`
            : `${prev.month} → ${cur.month}: output ${prev.deliveredQty} → ${cur.deliveredQty}, cost ${prev.actualCost} → ${cur.actualCost}.`);
          cite('ProductionOrderHeaders', 'EndedDate,ScheduledQuantity', 'monthlyTrends', trends.length);
        }
        break;
      }
    }
  }

  const relevantKpis = def.primaryKpis.map(kpiOf).filter((k): k is KpiDefinition => Boolean(k))
    .map((k) => ({ id: k.id, name: k.name, value: k.value, unit: k.unit }));
  const answer = locale === 'ar'
    ? `${def.titleAr} — بناءً على بيانات Dynamics 365 الفعلية (${ctx.facts.period.from} إلى ${ctx.facts.period.to}):\n${bullets.join('\n')}`
    : `${def.titleEn} — grounded in live Dynamics 365 ERP records (${ctx.facts.period.from} to ${ctx.facts.period.to}):\n${bullets.join('\n')}`;

  return {
    role,
    question,
    locale,
    routedTools: routed,
    answer,
    bullets,
    citations: citations.slice(0, 12),
    kpis: relevantKpis,
    limitations: [
      'Deterministic evidence-grounded responses only; no generative text or external data is used.',
      ...ctx.facts.assumptions.slice(0, 2),
    ],
    generatedAt: new Date().toISOString(),
  };
}
