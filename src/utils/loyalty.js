// Customer loyalty points — client mirror of the server rules in
// stockSculpt-server/utils/loyalty.js (the server is authoritative;
// these constants only drive the POS display):
// earn 1 point per full 100 of the paid total, redeem in blocks of
// 100 points for 75 off, points expire after one year.
export const LOYALTY_EARN_PER = 100;
export const LOYALTY_REDEEM_BLOCK = 100;
export const LOYALTY_REDEEM_VALUE = 75;

export const pointsForAmount = (amount) =>
  Math.max(0, Math.floor((Number(amount) || 0) / LOYALTY_EARN_PER));

// How many 100-point blocks this customer can redeem against a bill.
export const maxRedeemBlocks = (balance, billTotal) =>
  Math.max(
    0,
    Math.min(
      Math.floor((Number(balance) || 0) / LOYALTY_REDEEM_BLOCK),
      Math.floor((Number(billTotal) || 0) / LOYALTY_REDEEM_VALUE)
    )
  );
