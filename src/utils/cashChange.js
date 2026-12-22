// Cash-received / change-due math for the POS. Amounts are rounded to
// cents so floating point never shows a change of $0.9999999.

const roundCents = (value) => Math.round(value * 100) / 100;

// The cash amount typed at the till: a number, or null when the field
// is empty or not a usable amount (blank, text, negative).
export const parseCashReceived = (value) => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (!text) return null;
  const amount = Number(text);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return roundCents(amount);
};

// Change to hand back and any shortfall, for a sale total and the
// cash received. Exactly one of the two is non-zero (both zero when
// the customer paid the exact amount).
export const cashChange = (total, received) => {
  const due = roundCents((Number(total) || 0) - (Number(received) || 0));
  return {
    change: due < 0 ? roundCents(-due) : 0,
    shortfall: due > 0 ? due : 0,
  };
};
