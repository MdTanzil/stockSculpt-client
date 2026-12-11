// Date-range filtering for the orders list. An order's date is its
// local calendar date as YYYY-MM-DD — the same date the orders table
// shows — so a range picked in the date fields lines up with the
// dates on screen. Bounds are inclusive; an empty bound means "no
// limit on that side". If the bounds are picked in reverse order they
// are swapped, so the range works either way round.

export const orderLocalDate = (order) => {
  const date = new Date(order?.createdAt);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}`;
};

export const isWithinDateRange = (order, from, to) => {
  if (!from && !to) return true;
  const date = orderLocalDate(order);
  if (!date) return false;
  const [low, high] = from && to && from > to ? [to, from] : [from, to];
  if (low && date < low) return false;
  if (high && date > high) return false;
  return true;
};

export const filterOrdersByDateRange = (orders, from, to) =>
  (orders || []).filter((order) => isWithinDateRange(order, from, to));
