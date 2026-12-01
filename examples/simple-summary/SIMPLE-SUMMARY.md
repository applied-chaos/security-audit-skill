# acme-orders

Security audit summary · at `0123456789ab (main)` · standard profile · 1 December 2026

This is a synthetic sample for previewing report themes. An attacker can read the whole order database through the search box, and any customer can read other customers' orders.

| Group | Critical | High | Medium | Low | Total |
|---|---:|---:|---:|---:|---:|
| Fix first | 1 | 1 | 1 | 0 | 3 |
| Other findings | 0 | 0 | 0 | 1 | 1 |
| **All findings** | 1 | 1 | 1 | 1 | 4 |

Fix first lists every Critical and High finding, plus any Medium finding that an attacker can use without an account. 1 more lead needs validation and have no severity yet.

## Fix first

### F-001: Order search runs attacker-written SQL

**Critical** · SQL injection

One request exposes the whole database.

**What is wrong.** The order search puts the `q` value straight into a SQL query. An attacker can change what the query does.

**Worst case.** A logged-in customer reads every order and customer record in the database.

**Where in the code.** `src/orders/search.py:42`, `src/db/raw.py:18`

**How to prove it** (on a non-production copy only).

```sh
curl -s "$HOST/orders/search?q=1%27%20OR%20pg_sleep(5)--" -H "Authorization: Bearer $TOKEN"
```

**Expected.** The response takes about five seconds longer than a normal search.

**How to fix it.** Pass `q` as a bound parameter in `src/orders/search.py` instead of building the SQL string.

Change in `src/orders/search.py`:

```
def search_orders(db, q):
    return db.execute(
        "SELECT id, total FROM orders WHERE reference ILIKE %s",
        (f"%{q}%",),
    ).fetchall()
```

Read more: [CWE-89](https://cwe.mitre.org/data/definitions/89.html) · [OWASP A03:2021](https://owasp.org/Top10/A03_2021-Injection/)

### F-002: Customers can read other customers' orders

**High** · Missing authorisation check

Every customer's orders are exposed.

**What is wrong.** `GET /orders/{id}` returns any order. It does not check that the order belongs to the caller.

**Worst case.** A customer reads the names, addresses and items of other customers' orders.

**Where in the code.** `src/orders/views.py:77`

**How to prove it** (on a non-production copy only).

```sh
curl -s "$HOST/orders/VICTIM_ID" -H "Authorization: Bearer $TOKEN"
```

**Expected.** The response is another test customer's order.

**How to fix it.** Check that the order's customer id matches the caller before returning it.

Change in `src/orders/views.py`:

```
@@ -74,4 +74,6 @@ def show_order(request, order_id):
     """Return one order to its owner."""
-    order = Order.objects.get(pk=order_id)
+    order = get_object_or_404(Order, pk=order_id)
+    if order.customer_id != request.user.customer_id:
+        raise PermissionDenied
     return JsonResponse(order.as_dict())
```

Read more: [CWE-639](https://cwe.mitre.org/data/definitions/639.html) · [OWASP A01:2021](https://owasp.org/Top10/A01_2021-Broken_Access_Control/)

### F-003: Password reset can be flooded

**Medium** · Missing rate limit

Anyone can do this without an account.

**What is wrong.** Anyone can request a password reset email as often as they like.

**Worst case.** An attacker floods a customer's inbox and the mail provider throttles the service.

**Where in the code.** `src/auth/reset.py:23`

**How to prove it.**

Read `src/auth/reset.py` line 23. No limit is applied before the email is sent.

**How to fix it.** Limit reset requests per email address and per client address.

Read more: [CWE-770](https://cwe.mitre.org/data/definitions/770.html) · [OWASP A04:2021](https://owasp.org/Top10/A04_2021-Insecure_Design/)

## Other findings

### F-004: Errors show internal code paths

**Low** · Information disclosure

**What is wrong.** An unexpected error returns the full stack trace to the caller.

**Worst case.** An attacker learns file paths and library versions that help plan other attacks.

**Where in the code.** `src/app.py:112`

**How to prove it** (on a non-production copy only).

```sh
curl -s "$HOST/orders/not-a-number"
```

**Expected.** The response body contains a Python stack trace.

**How to fix it.** Return a fixed error message and log the trace on the server only.

Read more: [CWE-209](https://cwe.mitre.org/data/definitions/209.html) · [OWASP A05:2021](https://owasp.org/Top10/A05_2021-Security_Misconfiguration/)

## Needs validation

These leads have real source evidence, but one fact is still missing. They are not confirmed findings and have no severity.

### NV-001: Payment webhooks may skip the signature check

Authentication bypass

**What may be wrong.** The webhook handler skips the signature check when a setting is empty.

**What is not yet known.** The production value of `WEBHOOK_SECRET` is not known from the source.

**Next step.** Ask the owner to confirm `WEBHOOK_SECRET` is set in every environment.

## Hardening

These are not findings. Each change would make a future bug harder to reach or less harmful.

- Set a short lifetime on session cookies.

## Method and limits

- **Repository:** example/acme-orders
- **Source:** 0123456789abcdef0123456789abcdef01234567 (main)
- **Scope:** The whole repository
- **Profile:** standard (the default depth)

The audit splits the code into areas: one entry point checked for one kind of attack.

| Area status | Meaning | Areas |
|---|---|---:|
| Covered | Checked; nothing open. | 5 |
| Candidate | Checked; raised a possible finding, then verified or ruled out. | 1 |
| Blocked | Partly checked; a missing fact stopped the check. | 0 |
| Deferred | Not checked in this run. | 0 |
| Out of scope | Outside the scope asked for. | 0 |
| **All areas** | | 6 |

- No proof was run against a live or production system. Every proof is for a non-production copy with test data.

---

An Applied Entropy project
