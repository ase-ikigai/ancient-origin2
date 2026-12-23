// Every order goes through these, in this order (ORDER_STEPS in server.py). It can be cancelled on the way.
export const ORDER_STEPS = ["Order placed", "Order approved by manufacturing", "Order ready for dispatch", "Order sent for packing", "Out for delivery", "Delivered"];
export const [NEW_ORDER] = ORDER_STEPS;
// Finished one way or the other: kept with the old orders, away from the ones still moving
export const isOld = (status) => status === "Delivered" || status === CANCELLED;
export const WITH_COURIER = "Out for delivery"; // needs the courier's tracking number
export const DELIVERED = "Delivered";
export const CANCELLED = "Cancelled";
