"""What the emails about an order say: one to the customer and one to the orders desk, at every step."""
from datetime import datetime, timedelta, timezone

IST = timezone(timedelta(hours=5, minutes=30))

SAYS = {
    "Order placed": "Thank you for your order. We have received it, and will write to you at every step.",
    "Order approved by manufacturing": "Your order has been approved by our manufacturing team.",
    "Order ready for dispatch": "Your order is ready for dispatch.",
    "Order sent for packing": "Your order has been sent for packing.",
    "Out for delivery": "Your order is out for delivery.",
    "Delivered": "Your order has been delivered. We hope you love it.",
    "Cancelled": "Your order has been cancelled. If you didn't expect this, or have already paid, reply to this email and we'll help.",
    "Payment received": "We have received your payment. Thank you.",
}
STEPS = list(SAYS)[:6]  # from placed to delivered
PAYMENT = {"paid": "Paid", "awaiting_transfer": "Waiting for the customer's payment", "pay_later": "Payment on confirmation"}


def money(n) -> str:
    return f"₹{n:,.2f}".removesuffix(".00")


def lines(o: dict) -> str:
    return "\n".join([*(f"- {i['name']} x {i['qty']}: {money(i['price'] * i['qty'])}" for i in o["items"]), f"Subtotal: {money(o['total'])}"])


def subject(o: dict, status: str) -> str:
    return f"Order {o['order_number']}: {status}"


def courier(o: dict, status: str) -> list:
    return [f"Courier tracking number: {o['tracking_number']}"] if status == "Out for delivery" and o.get("tracking_number") else []


def progress(o: dict, status: str) -> list:
    """Every step of the order, with the day each was reached, so the email shows all of it. `status` is
    what the email is about; a payment isn't a step, so then it's wherever the order has got to."""
    now = o.get("status") if status == "Payment received" else status
    if now not in STEPS:
        return []
    days = {e["status"]: datetime.fromisoformat(e["at"]).astimezone(IST).strftime("%d %b %Y").lstrip("0") for e in o.get("timeline", [])}
    at = STEPS.index(now)
    done = lambda n, s: f"✓ {s}" + (f", {days[s]}" if s in days else "") + (" (now)" if n == at and s != STEPS[-1] else "")
    return ["Your order's progress\n" + "\n".join(done(n, s) if n <= at else f"○ {s}" for n, s in enumerate(STEPS))]


def how_to_pay(o: dict, pay: dict) -> str:
    rows = [("UPI ID", "upi_id"), ("Name", "account_name"), ("Account number", "account_number"), ("IFSC", "ifsc"), ("Bank", "bank_name")]
    return "\n".join([f"If you haven't paid yet, send {money(o['total'])} to:", *(f"{label}: {pay[k]}" for label, k in rows if pay.get(k)), f"Reference: {o['order_number']}"])


def for_customer(o: dict, status: str, brand: dict, site: str, pay: dict = None) -> str:
    """`pay` is where the money goes, while it's still owed."""
    return "\n\n".join([
        f"Namaste {o['customer']['name']},", SAYS[status], *courier(o, status), *progress(o, status),
        *([how_to_pay(o, pay)] if pay else []),
        f"Order {o['order_number']}\n{lines(o)}",
        *([f"To follow your order, sign in and open Orders in the menu:\n{site}/store"] if site and o.get("user_id") else []),
        "\n".join(filter(None, [brand["name"], brand["phone"]])),
    ]) + "\n"


def for_desk(o: dict, entry: dict, site: str) -> str:
    c = o["customer"]
    return "\n\n".join([
        f"{entry['status']}\nBy {'the customer' if entry['by_role'] == 'customer' else entry['by_name']}" + (f"\n{entry['note']}" if entry["note"] else ""),
        "Customer\n" + "\n".join(filter(None, [c["name"], c["phone"], c.get("email"), c["address"]])),
        f"Order {o['order_number']}\n{lines(o)}\nPayment: {PAYMENT.get(o['payment_status'], o['payment_status'])}" + (f", to {o['payee_name']}" if o.get("payee_name") else ""),
        *([f"Open it in the workspace:\n{site}/admin?view=orders&order={o['id']}"] if site else []),
    ]) + "\n"
