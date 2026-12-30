"""Interest on a savings account, recorded through the Streams page."""

from datetime import datetime

import pytest

import mankkoo.data_for_test as td
import mankkoo.event_store as es


def _add(client, account, version, data, kind="InterestCredited", day="2026-02-01"):
    return client.post(
        f"/api/streams/{account.id}/events",
        json={"type": kind, "version": version, "occuredAt": day, "data": data},
    )


def _interest(amount, first="2026-02", last="2026-02"):
    return {"amount": amount, "fromMonth": first, "toMonth": last}


def _listed(client, endpoint, account):
    rows = client.get(f"/api/{endpoint}").get_json()
    return next(row for row in rows if row["id"] == str(account.id))


def test_only_explicit_interest_is_profit_and_each_credit_counts_once(test_client):
    account = td.any_account_stream("savings")
    checking = td.any_account_stream()
    es.create([account, checking])
    old = {"amount": 100, "title": "Interest 2025-11"}
    _add(test_client, account, 1, old, "MoneyDeposited", "2025-12-01")

    assert _listed(test_client, "accounts", account)["profit"] is None
    assert _listed(test_client, "investments", account)["profit"] is None
    assert "profit" not in _listed(test_client, "accounts", checking)

    data = _interest("10,005", "2025-12", "2026-01")
    response = _add(test_client, account, 2, {**data, "balance": 999})

    assert response.status_code == 201
    credit = es.load(account.id)[-1]
    assert credit.event_type == "InterestCredited"
    assert credit.data == {
        "fromMonth": "2025-12",
        "toMonth": "2026-01",
        "title": "Interest 2025-12 to 2026-01",
        "amount": 10.01,
        "currency": "PLN",
        "balance": 110.01,
    }
    operations = test_client.get(f"/api/accounts/{account.id}/operations").get_json()
    assert operations[0]["title"] == credit.data["title"]
    transactions = test_client.get(
        f"/api/investments/transactions/{account.id}"
    ).get_json()
    assert transactions[0]["eventType"] == "Interest Credited"
    assert transactions[0]["totalValue"] == 10.01
    assert transactions[0]["balance"] == 110.01

    _add(test_client, account, 3, _interest(0.29))
    _add(test_client, account, 4, {"amount": 5}, "MoneyWithdrawn")
    listed = _listed(test_client, "investments", account)
    assert listed["balance"] == 105.30
    assert listed["profit"] == 10.30
    assert listed["deposited"] is listed["profitPercentage"] is listed["units"] is None
    assert _listed(test_client, "accounts", account)["profit"] == 10.30
    wallet = test_client.get("/api/investments/profit?wallet=Default").get_json()
    assert wallet["total"]["profit"] == 0


def test_credit_continues_from_old_operations_without_saved_balances(test_client):
    account = td.any_account_stream("savings")
    account.metadata = {}
    account.labels = {}
    es.create([account])
    day = datetime(2026, 1, 31)
    es.store(
        [
            es.Event("account", account.id, "MoneyDeposited", {"amount": "90"}, day, 1),
            es.Event("account", account.id, "MoneyWithdrawn", {"amount": "10"}, day, 2),
        ]
    )

    response = _add(test_client, account, 3, _interest("0,05"))

    assert response.status_code == 201
    assert _listed(test_client, "accounts", account)["profit"] == 0.05
    listed = _listed(test_client, "investments", account)
    assert listed["balance"] == 80.05
    assert listed["profit"] == 0.05


def test_removed_interest_does_not_count_when_its_version_is_reused(test_client):
    account = td.any_account_stream("savings", wallet="")
    es.create([account])
    _add(test_client, account, 1, _interest(5))
    _add(test_client, account, 2, _interest(10))

    assert _listed(test_client, "accounts", account)["profit"] == 15
    test_client.delete(f"/api/streams/{account.id}/events/2")
    _add(test_client, account, 2, _interest(2))

    assert _listed(test_client, "accounts", account)["profit"] == 7
    listed = _listed(test_client, "investments", account)
    assert listed["profit"] == listed["balance"] == 7


@pytest.mark.parametrize(
    "data",
    [
        {"amount": 1, "toMonth": "2026-01"},
        {"amount": 1, "fromMonth": "2026-01"},
        _interest(1, "2026-1"),
        _interest(1, "2025-13"),
        _interest(1, "2026-01-01"),
        _interest(1, "2026-02", "2026-01"),
        _interest(1, "2026-01", "2026-03"),
        _interest(None),
        _interest("NaN"),
        _interest("Infinity"),
        _interest(True),
        _interest(0),
        _interest(-1),
        _interest(0.004),
        {**_interest(1), "currency": "USD"},
    ],
)
def test_invalid_interest_is_refused_without_storing_an_event(test_client, data):
    account = td.any_account_stream("savings")
    es.create([account])

    response = _add(test_client, account, 1, data)

    assert response.status_code == 400
    assert es.load(account.id) == []


@pytest.mark.parametrize(
    "kind, subtype", [("account", "checking"), ("retirement", "savings")]
)
def test_interest_is_only_for_savings_accounts(test_client, kind, subtype):
    stream = td.any_stream(kind, subtype)
    es.create([stream])

    response = _add(test_client, stream, 1, _interest(1))

    assert response.status_code == 400
    assert es.load(stream.id) == []


def test_the_credit_date_follows_stream_order_even_for_an_earlier_period(test_client):
    account = td.any_account_stream("savings")
    es.create([account])
    _add(test_client, account, 1, {"amount": 100}, "MoneyDeposited")
    data = _interest(5, "2026-01", "2026-01")

    response = _add(test_client, account, 2, data, day="2026-01-31")

    assert response.status_code == 400
    assert "2026-02-01" in response.get_json()["message"]
    assert _add(test_client, account, 2, data).status_code == 201
