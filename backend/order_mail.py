"""What the emails about an order say: one to the customer and one to the orders desk, at every step.
The customer's are light-hearted, in full and proper words with no slang, and the order number, what to
pay and how to track it are always stated plainly. A cancelled order is no time for jokes. The desk's are
plain."""
from datetime import datetime, timedelta, timezone

IST = timezone(timedelta(hours=5, minutes=30))

SAYS = {
    "Order placed": "Hooray! Your order is safely with us, and there are smiles all round. We'll write to you at every step, so that waiting for the parcel is half the fun.",
    "Order approved by manufacturing": "Good news travels fast: our manufacturing team has looked over your order and given it a cheerful nod of approval.",
    "Order ready for dispatch": "Your order is ready for dispatch. It is standing by the door with its bags packed, so to speak, and it can hardly wait to meet you.",
    "Order sent for packing": "Your order has been sent for packing, which is the nearest a parcel ever comes to a day at the spa. Next stop: the road to you.",
    "Out for delivery": "Your order is out for delivery and on its way to you. Do listen for the doorbell, and feel free to practise your surprised face.",
    "Delivered": "Ta-da! Your order has been delivered. Unwrap it slowly or all at once; we promise not to tell. We hope you love it, and if anything isn't quite right, reply to this email and we'll help. When you have had a chance to enjoy it, we would love a quick star rating: sign in, open Orders, and tell us what you think.",
    "Cancelled": "Your order has been cancelled. If you didn't expect this, or have already paid, reply to this email and we'll help.",
    "Payment received": "Your payment has arrived, safe and sound. We have received it with thanks and a small, dignified dance.",
}
SUBJECTS = {
    "Order placed": "Hooray, we have your order {n}!",
    "Order approved by manufacturing": "Order {n} has won a nod of approval",
    "Order ready for dispatch": "Order {n} is ready and raring to travel",
    "Order sent for packing": "Order {n} is off to be packed",
    "Out for delivery": "Knock, knock! Order {n} is out for delivery",
    "Delivered": "Ta-da! Order {n} has been delivered",
    "Cancelled": "Order {n} has been cancelled",
    "Payment received": "Thank you! Your payment for order {n} is here",
}
STEPS = list(SAYS)[:6]  # from placed to delivered
PAYMENT = {"paid": "Paid", "awaiting_transfer": "Waiting for the customer's payment", "pay_later": "Payment on confirmation"}


def money(n) -> str:
    return f"₹{n:,.2f}".removesuffix(".00")


def lines(o: dict) -> str:
    return "\n".join([*(f"- {i['name']} x {i['qty']}: {money(i['price'] * i['qty'])}" for i in o["items"]), f"Subtotal: {money(o['total'])}"])


def subject(o: dict, status: str) -> str:
    return f"Order {o['order_number']}: {status}"


def customer_subject(o: dict, status: str) -> str:
    return SUBJECTS[status].format(n=o["order_number"])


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
    return ["Your order's journey\n" + "\n".join(done(n, s) if n <= at else f"○ {s}" for n, s in enumerate(STEPS))]


def how_to_pay(o: dict, pay: dict) -> str:
    rows = [("UPI ID", "upi_id"), ("Name", "account_name"), ("Account number", "account_number"), ("IFSC", "ifsc"), ("Bank", "bank_name")]
    return "\n".join([f"One small thing: if you haven't paid yet, please send {money(o['total'])} to:", *(f"{label}: {pay[k]}" for label, k in rows if pay.get(k)), f"Reference: {o['order_number']}"])


def for_customer(o: dict, status: str, brand: dict, site: str, pay: dict = None) -> str:
    """`pay` is where the money goes, while it's still owed."""
    return "\n\n".join([
        f"Namaste {o['customer']['name']},", SAYS[status], *courier(o, status), *progress(o, status),
        *([how_to_pay(o, pay)] if pay else []),
        f"Order {o['order_number']}\n{lines(o)}",
        *([f"Curious where it is? Sign in and open Orders in the menu:\n{site}/store"] if site and o.get("user_id") else []),
        "\n".join(filter(None, ["With care," if status == "Cancelled" else "With a smile,", brand["name"], brand["phone"]])),
    ]) + "\n"


def for_desk(o: dict, entry: dict, site: str) -> str:
    c = o["customer"]
    return "\n\n".join([
        f"{entry['status']}\nBy {'the customer' if entry['by_role'] == 'customer' else entry['by_name']}" + (f"\n{entry['note']}" if entry["note"] else ""),
        "Customer\n" + "\n".join(filter(None, [c["name"], c["phone"], c.get("email"), c["address"]])),
        f"Order {o['order_number']}\n{lines(o)}\nPayment: {PAYMENT.get(o['payment_status'], o['payment_status'])}" + (f", to {o['payee_name']}" if o.get("payee_name") else ""),
        *([f"Open it in the workspace:\n{site}/admin?view=orders&order={o['id']}"] if site else []),
    ]) + "\n"
