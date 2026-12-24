import {
  dateKey,
  dateOf,
  nullableNum,
  num,
  round,
  str,
  type ManufacturingDataset,
} from './erp';

export interface Period {
  from: string;
  to: string;
}

export interface SourceRef {
  entitySet: string;
  field: string;
  recordKey?: string;
}

export interface ProductionOrderFact {
  orderNumber: string;
  itemNumber: string;
  name: string;
  status: string;
  remainderStatus: string;
  siteId: string;
  warehouseId: string;
  priority: number;
  scheduledQty: number;
  startedQty: number;
  remainingRafQty: number;
  deliveredQty: number;
  completionPct: number;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  startedDate: string | null;
  endedDate: string | null;
  deliveryDate: string | null;
  plannedLeadDays: number | null;
  actualLeadDays: number | null;
  delayDays: number | null;
  late: boolean;
  estimatedCost: number;
  actualCost: number;
  costVariance: number;
  laborHours: number;
  goodQty: number;
  errorQty: number;
  scrapRatePct: number;
}

export interface MaterialConsumptionFact {
  orderNumber: string;
  itemNumber: string;
  plannedQty: number;
  actualQty: number;
  varianceQty: number;
  variancePct: number | null;
  scrapQty: number;
  unitCost: number;
  excessCost: number;
}

export interface InventoryFact {
  itemNumber: string;
  productName: string;
  siteId: string;
  onHandQty: number;
  availableQty: number;
  reservedQty: number;
  onOrderQty: number;
  unitCost: number;
  valuation: number;
  consumptionQty: number;
  consumptionValue: number;
  turnover: number | null;
  daysOfCover: number | null;
}

export interface SupplierFact {
  vendorAccount: string;
  vendorName: string;
  vendorGroup: string;
  currency: string;
  poLines: number;
  orderedQty: number;
  receivedQty: number;
  orderValue: number;
  receivedValue: number;
  priceVarianceValue: number;
  priceVariancePct: number | null;
  onTimeLines: number;
  lateLines: number;
  onTimePct: number | null;
  avgLeadDays: number | null;
  leadTimeSamples: number;
  qualityRejectQty: number;
}

export interface ResourceFact {
  resourceId: string;
  resourceName: string;
  jobCount: number;
  scheduledHours: number;
  activeDays: number;
  utilizationPct: number | null;
  orderCount: number;
  errorQty: number;
}

export interface CostFact {
  orderNumber: string;
  itemNumber: string;
  estimatedMaterialCost: number;
  actualMaterialCost: number;
  estimatedLaborCost: number;
  actualLaborCost: number;
  estimatedTotalCost: number;
  actualTotalCost: number;
  variance: number;
  variancePct: number | null;
}

export interface EntityStatus {
  entitySet: string;
  rows: number;
  complete: boolean;
  fetchedAt: string;
  error?: string;
}

export interface ManufacturingFacts {
  period: Period;
  orders: ProductionOrderFact[];
  materialConsumption: MaterialConsumptionFact[];
  inventory: InventoryFact[];
  suppliers: SupplierFact[];
  resources: ResourceFact[];
  costs: CostFact[];
  monthlyTrends: Array<{ month: string; orders: number; deliveredQty: number; lateOrders: number; actualCost: number; errorQty: number }>;
  assumptions: string[];
  entityStatus: Record<string, EntityStatus>;
}

function dayDiff(a: Date, b: Date): number {
  return (a.getTime() - b.getTime()) / 86_400_000;
}

function groupBy<T>(rows: T[], keyFn: (row: T) => string): Map<string, T[]> {
  const result = new Map<string, T[]>();
  for (const row of rows) {
    const key = keyFn(row);
    const list = result.get(key);
    if (list) list.push(row);
    else result.set(key, [row]);
  }
  return result;
}

function periodOfDates(dates: Array<Date | null>): Period {
  const valid = dates.filter((d): d is Date => Boolean(d));
  if (valid.length === 0) {
    const today = new Date().toISOString().slice(0, 10);
    return { from: today, to: today };
  }
  const times = valid.map((d) => d.getTime());
  return {
    from: new Date(Math.min(...times)).toISOString().slice(0, 10),
    to: new Date(Math.max(...times)).toISOString().slice(0, 10),
  };
}

export function computeManufacturingFacts(
  data: ManufacturingDataset,
  options: { capacityHoursPerDay?: number } = {},
): ManufacturingFacts {
  const capacityHoursPerDay = options.capacityHoursPerDay ?? 8;
  const ordersRows = data.productionOrders.rows;
  const orderByNumber = new Map<string, Record<string, unknown>>();
  for (const row of ordersRows) orderByNumber.set(str(row.ProductionOrderNumber), row);

  // Cost facts from ProdCalcTransBiEntities (estimated CostAmount vs RealCostAmount).
  const calcByOrder = groupBy(data.prodCalcTrans.rows, (r) => str(r.CollectRefProdId || r.TransRefId));
  const costMap = new Map<string, CostFact>();
  for (const [orderNumber, rows] of calcByOrder) {
    let estimatedMaterialCost = 0;
    let actualMaterialCost = 0;
    let estimatedLaborCost = 0;
    let actualLaborCost = 0;
    for (const r of rows) {
      const isMaterial = str(r.CalcType).toLowerCase() === 'item' || str(r.BOM).toLowerCase() === 'yes' || Boolean(r.Resource);
      const estimated = num(r.CostAmount);
      const actual = num(r.RealCostAmount);
      if (isMaterial) {
        estimatedMaterialCost += estimated;
        actualMaterialCost += actual;
      } else {
        estimatedLaborCost += estimated;
        actualLaborCost += actual;
      }
    }
    const estimatedTotalCost = estimatedMaterialCost + estimatedLaborCost;
    const actualTotalCost = actualMaterialCost + actualLaborCost;
    const variance = actualTotalCost - estimatedTotalCost;
    costMap.set(orderNumber, {
      orderNumber,
      itemNumber: str(orderByNumber.get(orderNumber)?.ItemNumber),
      estimatedMaterialCost: round(estimatedMaterialCost),
      actualMaterialCost: round(actualMaterialCost),
      estimatedLaborCost: round(estimatedLaborCost),
      actualLaborCost: round(actualLaborCost),
      estimatedTotalCost: round(estimatedTotalCost),
      actualTotalCost: round(actualTotalCost),
      variance: round(variance),
      variancePct: estimatedTotalCost > 0 ? round((variance / estimatedTotalCost) * 100, 2) : null,
    });
  }

  // Route transactions: labor hours, good and error quantities per order (mapped via OperationNumber + resource).
  const routeOpsByOrderOp = new Map<string, Record<string, unknown>>();
  for (const op of data.productionRouteOperations.rows) {
    routeOpsByOrderOp.set(`${str(op.ProductionOrderNumber)}#${num(op.OperationNumber)}`, op);
  }
  const jobsByOrder = groupBy(data.productionRouteJobs.rows, (r) => str(r.ProductionOrderNumber));
  const routeTxByOrder = new Map<string, { hours: number; good: number; error: number; cost: number }>();
  for (const tx of data.productionRouteTransactions.rows) {
    const opKey = `${str(tx.OperationId)}|${num(tx.OperationNumber)}|${str(tx.OperationResourceId)}`;
    let orderNumber = '';
    for (const op of routeOpsByOrderOp.values()) {
      if (`${str(op.OperationId)}|${num(op.OperationNumber)}|${str(op.CostingOperationResourceId)}` === opKey) {
        orderNumber = str(op.ProductionOrderNumber);
        break;
      }
    }
    if (!orderNumber) {
      const jobs = jobsByOrder.get(str(tx.JobId)) ?? [];
      if (jobs.length) orderNumber = str(jobs[0]!.ProductionOrderNumber);
    }
    if (!orderNumber) continue;
    const acc = routeTxByOrder.get(orderNumber) ?? { hours: 0, good: 0, error: 0, cost: 0 };
    acc.hours += num(tx.RegisteredHours);
    acc.good += num(tx.ReportedGoodInventoryQuantity);
    acc.error += num(tx.ReportedErrorInventoryQuantity);
    acc.cost += num(tx.CostAmount);
    routeTxByOrder.set(orderNumber, acc);
  }

  // Production orders.
  const orders: ProductionOrderFact[] = ordersRows.map((row) => {
    const orderNumber = str(row.ProductionOrderNumber);
    const scheduledQty = num(row.ScheduledQuantity);
    const remaining = num(row.RemainingReportAsFinishedQuantity);
    const deliveredQty = Math.max(0, scheduledQty - remaining);
    const started = dateOf(row.StartedDate);
    const ended = dateOf(row.EndedDate) ?? dateOf(row.ReportedAsFinishedDate);
    const schedStart = dateOf(row.ScheduledStartDate);
    const schedEnd = dateOf(row.ScheduledEndDate);
    const delivery = dateOf(row.DeliveryDate);
    const plannedLeadDays = schedStart && schedEnd ? Math.max(0, round(dayDiff(schedEnd, schedStart), 2)) : null;
    const actualLeadDays = started && ended ? Math.max(0, round(dayDiff(ended, started), 2)) : null;
    const deadline = delivery ?? schedEnd;
    const delayDays = ended && deadline ? round(dayDiff(ended, deadline), 2) : null;
    const tx = routeTxByOrder.get(orderNumber) ?? { hours: 0, good: 0, error: 0, cost: 0 };
    const cost = costMap.get(orderNumber);
    const goodQty = tx.good > 0 ? tx.good : deliveredQty;
    const errorQty = tx.error;
    return {
      orderNumber,
      itemNumber: str(row.ItemNumber),
      name: str(row.ProductionOrderName),
      status: str(row.ProductionOrderStatus),
      remainderStatus: str(row.ProductionOrderRemainderStatus),
      siteId: str(row.ProductionSiteId),
      warehouseId: str(row.ProductionWarehouseId),
      priority: num(row.ProductionOrderPriority),
      scheduledQty,
      startedQty: num(row.StartedQuantity),
      remainingRafQty: remaining,
      deliveredQty: round(deliveredQty, 2),
      completionPct: scheduledQty > 0 ? round((deliveredQty / scheduledQty) * 100, 2) : 0,
      scheduledStart: schedStart ? dateKey(schedStart) : null,
      scheduledEnd: schedEnd ? dateKey(schedEnd) : null,
      startedDate: started ? dateKey(started) : null,
      endedDate: ended ? dateKey(ended) : null,
      deliveryDate: delivery ? dateKey(delivery) : null,
      plannedLeadDays,
      actualLeadDays,
      delayDays,
      late: delayDays !== null && delayDays > 0,
      estimatedCost: cost?.estimatedTotalCost ?? 0,
      actualCost: cost?.actualTotalCost ?? round(tx.cost, 2),
      costVariance: cost?.variance ?? 0,
      laborHours: round(tx.hours, 2),
      goodQty: round(goodQty, 2),
      errorQty: round(errorQty, 2),
      scrapRatePct: goodQty + errorQty > 0 ? round((errorQty / (goodQty + errorQty)) * 100, 3) : 0,
    };
  });

  // Material price lookup (active cost prices, latest per item).
  const priceByItem = new Map<string, { price: number; from: number }>();
  for (const p of data.itemPrices.rows) {
    if (str(p.IsActive).toLowerCase() !== 'yes' && str(p.IsActive).toLowerCase() !== 'true') continue;
    const item = str(p.ItemNumber);
    const from = dateOf(p.FromDate)?.getTime() ?? 0;
    const prev = priceByItem.get(item);
    if (prev === undefined || from >= prev.from) {
      const pq = num(p.PriceQuantity) || 1;
      priceByItem.set(item, { price: num(p.Price) / pq, from });
    }
  }
  const unitCostOf = (item: string): number => priceByItem.get(item)?.price ?? 0;

  // Material consumption: estimated BOM inventory requirement vs actual posting journal.
  // D365 ProductionOrderBillOfMaterialLines.EstimatedInventoryQuantity is the
  // order-level planned requirement; ProdJournalBomCDREntities.BOMConsump is
  // the actual posted consumption and BOMScrap the posted scrap quantity.
  const bomPlanned = new Map<string, number>();
  for (const line of data.productionBomLines.rows) {
    const key = `${str(line.ProductionOrderNumber)}#${str(line.ItemNumber)}`;
    const planned = nullableNum(line.EstimatedInventoryQuantity) ?? num(line.StartedInventoryQuantity);
    bomPlanned.set(key, (bomPlanned.get(key) ?? 0) + planned);
  }
  const bomActual = new Map<string, { consumed: number; scrap: number }>();
  for (const line of data.prodJournalBom.rows) {
    const key = `${str(line.ProdId)}#${str(line.ItemId)}`;
    const acc = bomActual.get(key) ?? { consumed: 0, scrap: 0 };
    acc.consumed += num(line.InventConsump) || num(line.BOMConsump);
    acc.scrap += num(line.BOMScrap);
    bomActual.set(key, acc);
  }
  const consumptionKeys = new Set<string>([...bomPlanned.keys(), ...bomActual.keys()]);
  const materialConsumption: MaterialConsumptionFact[] = [];
  for (const key of consumptionKeys) {
    const [orderNumber = '', itemNumber = ''] = key.split('#');
    const plannedQty = round(bomPlanned.get(key) ?? 0, 3);
    const actualAcc = bomActual.get(key) ?? { consumed: 0, scrap: 0 };
    const actualQty = round(actualAcc.consumed, 3);
    const varianceQty = round(actualQty - plannedQty, 3);
    const unitCost = unitCostOf(itemNumber);
    materialConsumption.push({
      orderNumber,
      itemNumber,
      plannedQty,
      actualQty,
      varianceQty,
      variancePct: plannedQty > 0 ? round((varianceQty / plannedQty) * 100, 2) : null,
      scrapQty: round(actualAcc.scrap, 3),
      unitCost: round(unitCost, 4),
      excessCost: round(Math.max(0, varianceQty) * unitCost, 2),
    });
  }

  // Inventory valuation & turnover.
  const consumptionByItem = new Map<string, { qty: number; value: number }>();
  for (const fact of materialConsumption) {
    const acc = consumptionByItem.get(fact.itemNumber) ?? { qty: 0, value: 0 };
    acc.qty += Math.max(0, fact.actualQty);
    acc.value += Math.max(0, fact.actualQty) * fact.unitCost;
    consumptionByItem.set(fact.itemNumber, acc);
  }
  const inventory: InventoryFact[] = data.inventorySitesOnHand.rows.map((row) => {
    const itemNumber = str(row.ItemNumber);
    const onHand = num(row.OnHandQuantity);
    const unitCost = unitCostOf(itemNumber);
    const consumption = consumptionByItem.get(itemNumber) ?? { qty: 0, value: 0 };
    const valuation = round(onHand * unitCost, 2);
    const spanDays = Math.max(
      1,
      dayDiff(
        new Date(periodOfDates(orders.map((o) => (o.endedDate ? new Date(o.endedDate) : null))).to + 'T00:00:00Z'),
        new Date(periodOfDates(orders.map((o) => (o.endedDate ? new Date(o.endedDate) : null))).from + 'T00:00:00Z'),
      ),
    );
    const avgDailyConsumption = consumption.value / spanDays;
    return {
      itemNumber,
      productName: str(row.ProductName),
      siteId: str(row.InventorySiteId),
      onHandQty: round(onHand, 3),
      availableQty: round(num(row.AvailableOnHandQuantity), 3),
      reservedQty: round(num(row.ReservedOnHandQuantity), 3),
      onOrderQty: round(num(row.OnOrderQuantity), 3),
      unitCost: round(unitCost, 4),
      valuation,
      consumptionQty: round(consumption.qty, 3),
      consumptionValue: round(consumption.value, 2),
      turnover: valuation > 0 ? round(consumption.value / valuation, 3) : null,
      daysOfCover: avgDailyConsumption > 0 ? round(onHand / (consumption.qty / spanDays), 1) : null,
    };
  });

  // Supplier performance from PO headers/lines + packing slip receipts.
  const vendorByAccount = new Map<string, Record<string, unknown>>();
  for (const v of data.vendors.rows) vendorByAccount.set(str(v.VendorAccountNumber), v);
  const vendorByPo = new Map<string, string>();
  for (const h of data.purchaseOrderHeaders.rows) {
    vendorByPo.set(str(h.PurchaseOrderNumber), str(h.OrderVendorAccountNumber));
  }
  // VendPackingSlipTransBiEntities is a BI view aggregated at PO × item level
  // (no RecId link to individual PurchaseOrderLinesV2 rows). Aggregate PO lines
  // to the same grain before joining to avoid double counting receipts.
  const receiptsByPoItem = new Map<string, Array<Record<string, unknown>>>();
  for (const r of data.vendPackingSlipTrans.rows) {
    const key = `${str(r.OrigPurchid)}#${str(r.ItemId)}`;
    const list = receiptsByPoItem.get(key) ?? [];
    list.push(r);
    receiptsByPoItem.set(key, list);
  }
  const poLinesByPoItem = new Map<string, Array<Record<string, unknown>>>();
  for (const line of data.purchaseOrderLines.rows) {
    if (str(line.IsDeleted).toLowerCase() === 'yes') continue;
    const key = `${str(line.PurchaseOrderNumber)}#${str(line.ItemNumber)}`;
    const list = poLinesByPoItem.get(key) ?? [];
    list.push(line);
    poLinesByPoItem.set(key, list);
  }
  const supplierAcc = new Map<string, SupplierFact>();
  const getSupplier = (vendorAccount: string): SupplierFact => {
    let s = supplierAcc.get(vendorAccount);
    if (!s) {
      const v = vendorByAccount.get(vendorAccount);
      s = {
        vendorAccount,
        vendorName: str(v?.VendorOrganizationName) || str(v?.VendorKnownAsName) || vendorAccount,
        vendorGroup: str(v?.VendorGroupId),
        currency: str(v?.CurrencyCode),
        poLines: 0, orderedQty: 0, receivedQty: 0, orderValue: 0, receivedValue: 0,
        priceVarianceValue: 0, priceVariancePct: null, onTimeLines: 0, lateLines: 0,
        onTimePct: null, avgLeadDays: null, leadTimeSamples: 0, qualityRejectQty: 0,
      };
      supplierAcc.set(vendorAccount, s);
    }
    return s;
  };
  for (const [key, lines] of poLinesByPoItem) {
    const po = str(lines[0]!.PurchaseOrderNumber);
    const vendorAccount = vendorByPo.get(po) ?? '';
    if (!vendorAccount) continue;
    const s = getSupplier(vendorAccount);
    const ordered = lines.reduce((sum, l) => sum + num(l.OrderedPurchaseQuantity), 0);
    const orderValue = lines.reduce((sum, l) => sum + num(l.LineAmount), 0);
    const weightedUnitPrice = ordered > 0
      ? lines.reduce((sum, l) => sum + num(l.PurchasePrice) / (num(l.PurchasePriceQuantity) || 1) * num(l.OrderedPurchaseQuantity), 0) / ordered
      : 0;
    s.poLines += lines.length;
    s.orderedQty += ordered;
    s.orderValue += orderValue;
    const receipts = receiptsByPoItem.get(key) ?? [];
    const received = receipts.reduce((sum, r) => sum + num(r.Qty), 0);
    const receivedVal = receipts.reduce((sum, r) => sum + num(r.LineAmount_W), 0);
    s.receivedQty += received;
    s.receivedValue += receivedVal;
    if (received > 0 && weightedUnitPrice > 0) {
      s.priceVarianceValue += receivedVal - received * weightedUnitPrice;
    }
    const expectedCandidates = [
      ...lines.map((l) => dateOf(l.RequestedDeliveryDate)),
      ...receipts.map((r) => dateOf(r.PurchaseLineExpectedDeliveryDate)),
    ].filter((d): d is Date => Boolean(d));
    const expected = expectedCandidates.length ? new Date(Math.min(...expectedCandidates.map((d) => d.getTime()))) : null;
    const deliveryDates = receipts.map((r) => dateOf(r.DeliveryDate)).filter((d): d is Date => Boolean(d));
    if (expected && deliveryDates.length) {
      const latest = new Date(Math.max(...deliveryDates.map((d) => d.getTime())));
      if (latest.getTime() > expected.getTime() + 86_400_000) s.lateLines += 1;
      else s.onTimeLines += 1;
      const confirmed = lines.map((l) => dateOf(l.ConfirmedDeliveryDate)).filter((d): d is Date => Boolean(d));
      const baseline = confirmed.length ? new Date(Math.min(...confirmed.map((d) => d.getTime()))) : expected;
      s.avgLeadDays = (s.avgLeadDays ?? 0) + Math.max(0, dayDiff(latest, baseline));
      s.leadTimeSamples += 1;
    }
    for (const r of receipts) s.qualityRejectQty += num(r.RejectedQty_IN);
  }
  const suppliers = [...supplierAcc.values()].map((s) => ({
    ...s,
    orderedQty: round(s.orderedQty, 2),
    receivedQty: round(s.receivedQty, 2),
    orderValue: round(s.orderValue, 2),
    receivedValue: round(s.receivedValue, 2),
    priceVarianceValue: round(s.priceVarianceValue, 2),
    priceVariancePct: s.orderValue > 0 ? round((s.priceVarianceValue / s.orderValue) * 100, 2) : null,
    onTimePct: s.onTimeLines + s.lateLines > 0 ? round((s.onTimeLines / (s.onTimeLines + s.lateLines)) * 100, 1) : null,
    avgLeadDays: s.leadTimeSamples > 0 ? round((s.avgLeadDays ?? 0) / s.leadTimeSamples, 1) : null,
    qualityRejectQty: round(s.qualityRejectQty, 2),
  })).sort((a, b) => b.orderValue - a.orderValue);

  // Resource utilization from scheduled production route jobs.
  const resourceNames = new Map<string, string>();
  for (const r of data.resources.rows) resourceNames.set(str(r.ResourceId), str(r.ResourceName));
  const resourceAcc = new Map<string, { hours: number; days: Set<string>; orders: Set<string>; jobs: number; errorQty: number }>();
  for (const job of data.productionRouteJobs.rows) {
    if (str(job.IsJobCancelled).toLowerCase() === 'yes') continue;
    const id = str(job.OperationsResourceId);
    if (!id) continue;
    const acc = resourceAcc.get(id) ?? { hours: 0, days: new Set<string>(), orders: new Set<string>(), jobs: 0, errorQty: 0 };
    acc.hours += num(job.CalculatedJobDurationHours) || num(job.ScheduledJobDurationHours);
    const day = dateKey(job.ScheduledFromDate);
    if (day) acc.days.add(day);
    const order = str(job.ProductionOrderNumber);
    if (order) acc.orders.add(order);
    acc.jobs += 1;
    resourceAcc.set(id, acc);
  }
  const resources: ResourceFact[] = [...resourceAcc.entries()].map(([resourceId, acc]) => {
    const availableHours = Math.max(capacityHoursPerDay, acc.days.size * capacityHoursPerDay);
    return {
      resourceId,
      resourceName: resourceNames.get(resourceId) ?? resourceId,
      jobCount: acc.jobs,
      scheduledHours: round(acc.hours, 2),
      activeDays: acc.days.size,
      utilizationPct: availableHours > 0 ? round((acc.hours / availableHours) * 100, 1) : null,
      orderCount: acc.orders.size,
      errorQty: round(acc.errorQty, 2),
    };
  }).sort((a, b) => b.scheduledHours - a.scheduledHours);

  const period = periodOfDates([
    ...orders.map((o) => (o.endedDate ? new Date(`${o.endedDate}T00:00:00Z`) : null)),
    ...orders.map((o) => (o.scheduledEnd ? new Date(`${o.scheduledEnd}T00:00:00Z`) : null)),
    ...data.inventoryMovements.rows.map((r) => dateOf(r.TransactionDate)),
  ]);

  const monthlyAcc = new Map<string, { orders: number; deliveredQty: number; lateOrders: number; actualCost: number; errorQty: number }>();
  for (const o of orders) {
    const month = (o.endedDate ?? o.scheduledEnd ?? '').slice(0, 7);
    if (!month) continue;
    const acc = monthlyAcc.get(month) ?? { orders: 0, deliveredQty: 0, lateOrders: 0, actualCost: 0, errorQty: 0 };
    acc.orders += 1;
    acc.deliveredQty += o.deliveredQty;
    if (o.late) acc.lateOrders += 1;
    acc.actualCost += o.actualCost;
    acc.errorQty += o.errorQty;
    monthlyAcc.set(month, acc);
  }
  const monthlyTrends = [...monthlyAcc.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, acc]) => ({
    month,
    orders: acc.orders,
    deliveredQty: round(acc.deliveredQty, 2),
    lateOrders: acc.lateOrders,
    actualCost: round(acc.actualCost, 2),
    errorQty: round(acc.errorQty, 2),
  }));

  return {
    period,
    orders,
    materialConsumption,
    inventory,
    suppliers,
    resources,
    costs: [...costMap.values()],
    monthlyTrends,
    assumptions: [
      `Inventory turnover uses single-point on-hand valuation × active cost prices (InventItemPricesV3) divided by observed material consumption value over ${period.from}..${period.to}; it is not an annualized accounting turnover.`,
      `Resource utilization assumes ${capacityHoursPerDay} available hours per active calendar day per resource (D365 ResourceSetups does not expose shift calendars in this integration).`,
      'Production delays are measured against DeliveryDate (fallback ScheduledEndDate) using EndedDate or ReportedAsFinishedDate.',
      'Material consumption variance compares ProductionOrderBillOfMaterialLines planned quantity against ProdJournalBomCDREntities actual consumption.',
      'Currency amounts are reported in the ERP record currency without FX conversion; multi-currency supplier comparisons should be interpreted accordingly.',
    ],
    entityStatus: Object.fromEntries(
      Object.entries(data).map(([key, ds]) => [key, {
        entitySet: ds.entitySet,
        rows: ds.rows.length,
        complete: ds.complete,
        fetchedAt: ds.fetchedAt,
        ...(ds.error ? { error: ds.error } : {}),
      }]),
    ),
  };
}

export interface KpiDefinition {
  id: string;
  name: string;
  category: 'production' | 'inventory' | 'procurement' | 'financial' | 'quality' | 'resource';
  value: number | null;
  unit: string;
  formula: string;
  sourceEntities: string[];
  period: Period;
  lastUpdate: string;
  complete: boolean;
  drilldown: { type: string; label: string };
  status: 'ok' | 'partial' | 'unavailable';
  detail?: string;
}

export function buildExecutiveKpis(facts: ManufacturingFacts, _data: ManufacturingDataset): KpiDefinition[] {
  const closed = facts.orders.filter((o) => o.endedDate !== null);
  const late = closed.filter((o) => o.late);
  const totalScheduled = facts.orders.reduce((s, o) => s + o.scheduledQty, 0);
  const totalDelivered = facts.orders.reduce((s, o) => s + o.deliveredQty, 0);
  const totalHours = facts.orders.reduce((s, o) => s + o.laborHours, 0);
  const totalGood = facts.orders.reduce((s, o) => s + o.goodQty, 0);
  const totalError = facts.orders.reduce((s, o) => s + o.errorQty, 0);
  const totalEstCost = facts.costs.reduce((s, c) => s + c.estimatedTotalCost, 0);
  const totalActCost = facts.costs.reduce((s, c) => s + c.actualTotalCost, 0);
  const totalInventoryValue = facts.inventory.reduce((s, i) => s + i.valuation, 0);
  const totalConsumptionValue = facts.inventory.reduce((s, i) => s + i.consumptionValue, 0);
  const materialExcess = facts.materialConsumption.reduce((s, m) => s + m.excessCost, 0);
  const priceVariance = facts.suppliers.reduce((s, v) => s + v.priceVarianceValue, 0);
  const statusMap = facts.entityStatus as Record<string, { entitySet: string; complete: boolean; fetchedAt: string; error?: string }>;
  const src = (keys: string[]) => [...new Set(keys.map((k) => statusMap[k]?.entitySet).filter(Boolean))] as string[];
  const lastUpdate = Object.values(statusMap).map((s) => s.fetchedAt).sort().at(-1) ?? new Date().toISOString();
  const complete = Object.values(statusMap).every((s) => s.complete && !s.error);
  const base = { period: facts.period, lastUpdate, complete, status: (complete ? 'ok' : 'partial') as 'ok' | 'partial' };

  const make = (
    id: string, name: string, category: KpiDefinition['category'], value: number | null, unit: string,
    formula: string, sourceKeys: string[], drilldown: { type: string; label: string }, detail?: string,
  ): KpiDefinition => ({ id, name, category, value, unit, formula, sourceEntities: src(sourceKeys), drilldown, detail, ...base });

  return [
    make('production_completion', 'Production completion rate', 'production',
      totalScheduled > 0 ? round((totalDelivered / totalScheduled) * 100, 1) : null, '%',
      'SUM(ScheduledQuantity - RemainingReportAsFinishedQuantity) / SUM(ScheduledQuantity) × 100',
      ['productionOrders'], { type: 'orders', label: 'Production orders' }),
    make('production_efficiency', 'Labor efficiency (units per hour)', 'production',
      totalHours > 0 ? round(totalGood / totalHours, 2) : null, 'units/hour',
      'SUM(ReportedGoodInventoryQuantity) / SUM(RegisteredHours)',
      ['productionRouteTransactions'], { type: 'resources', label: 'Resource hours' }),
    make('on_time_delivery', 'Production on-time rate', 'production',
      closed.length > 0 ? round(((closed.length - late.length) / closed.length) * 100, 1) : null, '%',
      'COUNT(orders with EndedDate <= DeliveryDate) / COUNT(closed orders) × 100',
      ['productionOrders'], { type: 'delays', label: 'Delayed orders' }),
    make('production_delay_days', 'Average delay of late orders', 'production',
      late.length > 0 ? round(late.reduce((s, o) => s + (o.delayDays ?? 0), 0) / late.length, 1) : 0, 'days',
      'AVG(EndedDate - DeliveryDate) for orders with positive delay',
      ['productionOrders'], { type: 'delays', label: 'Delayed orders' }),
    make('production_cost_variance', 'Production cost variance', 'financial',
      totalEstCost > 0 ? round(((totalActCost - totalEstCost) / totalEstCost) * 100, 2) : null, '%',
      '(SUM(RealCostAmount) - SUM(CostAmount)) / SUM(CostAmount) × 100',
      ['prodCalcTrans'], { type: 'costs', label: 'Cost variances' }),
    make('inventory_valuation', 'Inventory valuation', 'inventory',
      totalInventoryValue > 0 ? round(totalInventoryValue, 2) : null, 'currency',
      'SUM(InventorySitesOnHandV2.OnHandQuantity × active InventItemPricesV3.Price)',
      ['inventorySitesOnHand', 'itemPrices'], { type: 'inventory', label: 'Inventory items' }),
    make('inventory_turnover', 'Observed inventory turnover', 'inventory',
      totalInventoryValue > 0 ? round(totalConsumptionValue / totalInventoryValue, 3) : null, '×',
      'SUM(actual material consumption value) / SUM(on-hand valuation) over observed period',
      ['inventorySitesOnHand', 'prodJournalBom', 'itemPrices'], { type: 'inventory', label: 'Inventory items' }),
    make('material_consumption_variance', 'Material consumption variance', 'inventory',
      round(facts.materialConsumption.reduce((s, m) => s + m.varianceQty, 0), 2), 'units',
      'SUM(actual consumption) - SUM(planned BOM quantity)',
      ['productionBomLines', 'prodJournalBom'], { type: 'material', label: 'Material variances' }),
    make('material_excess_cost', 'Excess material consumption cost', 'financial',
      round(materialExcess, 2), 'currency',
      'SUM(MAX(0, actual - planned) × active item cost price)',
      ['productionBomLines', 'prodJournalBom', 'itemPrices'], { type: 'material', label: 'Material variances' }),
    make('procurement_on_time', 'Supplier on-time delivery', 'procurement',
      (() => { const on = facts.suppliers.reduce((s, v) => s + v.onTimeLines, 0); const lateC = facts.suppliers.reduce((s, v) => s + v.lateLines, 0); return on + lateC > 0 ? round((on / (on + lateC)) * 100, 1) : null; })(),
      '%', 'COUNT(receipt lines delivered <= requested date) / COUNT(dated receipt lines) × 100',
      ['purchaseOrderLines', 'vendPackingSlipTrans'], { type: 'suppliers', label: 'Supplier scorecard' }),
    make('purchase_price_variance', 'Purchase price variance', 'procurement',
      round(priceVariance, 2), 'currency',
      'SUM(receipt LineAmount_W - received Qty × PO PurchasePrice)',
      ['purchaseOrderLines', 'vendPackingSlipTrans'], { type: 'suppliers', label: 'Supplier scorecard' }),
    make('scrap_rate', 'Reported production scrap rate', 'quality',
      totalGood + totalError > 0 ? round((totalError / (totalGood + totalError)) * 100, 3) : null, '%',
      'SUM(ReportedErrorInventoryQuantity) / SUM(good + error quantity) × 100',
      ['productionRouteTransactions'], { type: 'scrap', label: 'Scrap transactions' }),
    make('resource_utilization', 'Average resource utilization', 'resource',
      facts.resources.length > 0 ? round(facts.resources.reduce((s, r) => s + (r.utilizationPct ?? 0), 0) / facts.resources.length, 1) : null,
      '%', 'AVG(scheduled resource hours / (active days × assumed 8h shift)) × 100',
      ['productionRouteJobs', 'resources'], { type: 'resources', label: 'Resources' }),
    make('erp_coverage', 'Analytical entity completeness', 'production',
      Object.values(statusMap).length > 0
        ? round((Object.values(statusMap).filter((s) => s.complete && !s.error).length / Object.values(statusMap).length) * 100, 1)
        : null, '%',
      'COUNT(complete entity scans) / COUNT(required entities) × 100',
      Object.keys(statusMap), { type: 'sources', label: 'Data sources' }),
  ];
}

export function buildIntelligenceFeed(facts: ManufacturingFacts, kpis: KpiDefinition[]) {
  const feed: Array<{ id: string; severity: 'info' | 'warning' | 'critical'; title: string; detail: string; kpiId?: string; sourceEntities: string[] }> = [];
  const closed = facts.orders.filter((o) => o.endedDate !== null);
  const delayed = closed.filter((o) => o.late).sort((a, b) => (b.delayDays ?? 0) - (a.delayDays ?? 0));
  if (delayed.length) {
    feed.push({
      id: 'delayed-orders', severity: delayed.length > closed.length * 0.2 ? 'critical' : 'warning',
      title: `${delayed.length} production order(s) finished after deadline`,
      detail: `Worst delay ${delayed[0]!.delayDays} day(s) on order ${delayed[0]!.orderNumber} (${delayed[0]!.itemNumber}).`,
      kpiId: 'on_time_delivery', sourceEntities: ['ProductionOrderHeaders'],
    });
  }
  const excess = facts.materialConsumption.filter((m) => m.variancePct !== null && m.variancePct > 3).sort((a, b) => b.excessCost - a.excessCost);
  if (excess.length) {
    feed.push({
      id: 'excess-consumption', severity: excess.length > 20 ? 'critical' : 'warning',
      title: `${excess.length} material line(s) exceeded planned BOM consumption by >3%`,
      detail: `Highest excess cost ${excess[0]!.excessCost} on ${excess[0]!.orderNumber}/${excess[0]!.itemNumber} (+${excess[0]!.variancePct}%).`,
      kpiId: 'material_consumption_variance', sourceEntities: ['ProductionOrderBillOfMaterialLines', 'ProdJournalBomCDREntities'],
    });
  }
  const costOutliers = facts.costs.filter((c) => c.variancePct !== null && Math.abs(c.variancePct) > 10).sort((a, b) => Math.abs(b.variancePct ?? 0) - Math.abs(a.variancePct ?? 0));
  if (costOutliers.length) {
    feed.push({
      id: 'cost-outliers', severity: 'warning',
      title: `${costOutliers.length} production order(s) with >10% cost variance`,
      detail: `Largest deviation ${costOutliers[0]!.variancePct}% on ${costOutliers[0]!.orderNumber} (${costOutliers[0]!.variance >= 0 ? 'overrun' : 'underrun'}).`,
      kpiId: 'production_cost_variance', sourceEntities: ['ProdCalcTransBiEntities'],
    });
  }
  const lateSuppliers = facts.suppliers.filter((s) => s.onTimePct !== null && s.onTimePct < 80);
  if (lateSuppliers.length) {
    feed.push({
      id: 'supplier-delays', severity: 'warning',
      title: `${lateSuppliers.length} supplier(s) below 80% on-time delivery`,
      detail: `Lowest: ${lateSuppliers[0]!.vendorName} (${lateSuppliers[0]!.vendorAccount}) at ${lateSuppliers[0]!.onTimePct}%.`,
      kpiId: 'procurement_on_time', sourceEntities: ['PurchaseOrderLinesV2', 'VendPackingSlipTransBiEntities'],
    });
  }
  const negativePPV = facts.suppliers.filter((s) => s.priceVarianceValue > 0).sort((a, b) => b.priceVarianceValue - a.priceVarianceValue);
  if (negativePPV.length) {
    feed.push({
      id: 'price-variance', severity: 'info',
      title: `Purchase price variance detected for ${negativePPV.length} supplier(s)`,
      detail: `Largest unfavorable variance ${negativePPV[0]!.priceVarianceValue} on ${negativePPV[0]!.vendorAccount}.`,
      kpiId: 'purchase_price_variance', sourceEntities: ['PurchaseOrderLinesV2', 'VendPackingSlipTransBiEntities'],
    });
  }
  const kpiCoverage = kpis.find((k) => k.id === 'erp_coverage');
  if (kpiCoverage && kpiCoverage.value !== null && kpiCoverage.value < 100) {
    feed.push({
      id: 'data-coverage', severity: 'info',
      title: 'Some ERP entity scans are incomplete',
      detail: 'KPIs include a partial flag where source entities were truncated or unavailable. Check the data freshness panel before acting.',
      kpiId: 'erp_coverage', sourceEntities: kpiCoverage.sourceEntities,
    });
  }
  return feed;
}
