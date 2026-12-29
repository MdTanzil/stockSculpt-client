// End-of-day (Z-report) summary for the POS: today's completed
// orders only — the money that should be in the drawer / card
// machine at close. "Today" is the local calendar day, matching the
// dates the orders table shows.

const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

export const isToday = (value, now = new Date()) => {
  const date = new Date(value);
  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
};

export const summarizeDay = (orders = [], now = new Date()) => {
  const todays = (orders || []).filter(
    (order) => order.orderStatus === "completed" && isToday(order.createdAt, now)
  );
  const byItem = new Map();
  const summary = {
    date: now,
    salesCount: todays.length,
    total: 0,
    cash: 0,
    card: 0,
    other: 0,
    loyaltyDiscount: 0,
    pointsRedeemed: 0,
    pointsEarned: 0,
    unitsSold: 0,
    topItems: [],
  };
  for (const order of todays) {
    const total = Number(order.totalPrice) || 0;
    summary.total += total;
    if (order.paymentMethod === "cash") summary.cash += total;
    else if (order.paymentMethod === "card") summary.card += total;
    else summary.other += total;
    summary.loyaltyDiscount += Number(order.loyaltyDiscount) || 0;
    summary.pointsRedeemed += Number(order.pointsRedeemed) || 0;
    summary.pointsEarned += Number(order.pointsEarned) || 0;
    for (const line of order.products || []) {
      const qty = Number(line.quantity) || 0;
      summary.unitsSold += qty;
      const name =
        line.product?.name || line.name || "Deleted product";
      const entry = byItem.get(name) || { name, quantity: 0 };
      entry.quantity += qty;
      byItem.set(name, entry);
    }
  }
  summary.topItems = [...byItem.values()]
    .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name))
    .slice(0, 5);
  for (const key of ["total", "cash", "card", "other", "loyaltyDiscount"]) {
    summary[key] = round2(summary[key]);
  }
  return summary;
};
