import datetime as dt


def open_wallet(mv, name):
    mv.page.get_by_role("option", name=name).click()


def open_etf(mv):
    mv.goto("/investments")
    open_wallet(mv, "Verify Wallet")
    mv.tile("Investments").get_by_role("cell", name="Verify ETF").click()
    mv.tile("Transactions").get_by_text("ETF Bought").wait_for()


def add_transaction(mv, action, total=None, units=None, price=None):
    mv.page.get_by_role("button", name="Add Transaction").click()
    modal = mv.modal()
    modal.locator("#eventType").select_option(action)
    if action == "price_update":
        modal.locator("#pricePerUnit").fill(price)
    else:
        modal.locator("#units").fill(units)
        modal.locator("#totalValue").fill(total)


def journey(mv):
    etf = mv.seed["etf"]
    before = mv.api("GET", "api/investments/indicators")["totalInvestments"]

    def wallet_value():  # from the view that is rebuilt last
        history = mv.api("GET", "api/investments/deposited-vs-value/history/by-type-per-wallet")
        return history["wallets"]["Verify Wallet"]["total"]["value"][-1]

    def row(tile, label):
        cells = mv.tile(tile).get_by_role("row").filter(has_text=label).get_by_role("cell")
        return [cell.replace("\xa0", " ") for cell in cells.all_inner_texts()]

    def stat(label, index=0):
        cell = mv.page.locator("[class*='StatStrip_cell']").filter(has=mv.page.get_by_text(label, exact=True)).nth(index)
        return cell.inner_text().replace("\xa0", " ")

    def dot(tile, label):
        return mv.tile(tile).get_by_role("row").filter(has_text=label).locator("[class*='Table_dot']").evaluate("e => e.style.backgroundColor")

    def toggle(name):
        return mv.tile("History").get_by_role("button", name=name, exact=True).evaluate("e => e.style.borderColor")

    value_before = wallet_value()
    # all wallets: the default view
    mv.goto("/investments")
    mv.tile("Asset types").get_by_role("cell", name="Etf").wait_for()
    mv.shot("all-wallets")
    mv.check(mv.page.get_by_role("option", name="All wallets").get_attribute("aria-selected") == "true", "All wallets is selected by default")
    wallet_dot = mv.page.get_by_role("option", name="Verify Wallet").locator("i").evaluate("e => e.style.backgroundColor")
    mv.check(wallet_dot == dot("Wallets", "Verify Wallet"), f"the wallet has one colour in the rail and the table: {wallet_dot}")
    etf_colour = dot("Asset types", "Etf")
    mv.check(etf_colour == toggle("Etf"), f"Etf has one colour in the table and the history toggle: {etf_colour}")
    mv.check(toggle("total") == "rgb(130, 11, 138)", "Total has its own colour")

    # the arrows move the selection of the rail
    mv.page.get_by_role("option", name="All wallets").focus()
    mv.page.keyboard.press("ArrowDown")
    mv.check(mv.page.get_by_role("option", name="Verify Wallet").get_attribute("aria-selected") == "true", "ArrowDown selects the next wallet")
    mv.check(mv.page.get_by_role("option", name="Verify Wallet").evaluate("e => e === document.activeElement"), "the focus follows the selection")
    mv.page.keyboard.press("ArrowUp")
    mv.check(mv.page.get_by_role("option", name="All wallets").get_attribute("aria-selected") == "true", "ArrowUp selects the previous item")

    open_etf(mv)
    mv.shot("before")
    mv.check(dot("Diversification", "Etf") == etf_colour and toggle("Etf") == etf_colour, "Etf keeps its colour in the wallet view")
    mv.check("Verify ETF" in mv.tile("Transactions").inner_text(), "Transactions names the clicked investment")
    selected = mv.tile("Investments").locator("tr[class*='selectedRow']")
    mv.check(selected.count() == 1 and "Verify ETF" in selected.inner_text(), "the clicked investment is highlighted")

    # savings take no events, so there is nothing to add them with
    mv.tile("Investments").get_by_role("cell", name="Verify Savings").click()
    mv.check(mv.page.get_by_role("button", name="Add Transaction").count() == 0, "no Add Transaction for a savings account")

    # another wallet view starts with nothing selected
    open_wallet(mv, "All wallets")
    open_wallet(mv, "Verify Wallet")
    mv.check(mv.tile("Transactions").get_by_text("ETF Bought").count() == 0, "switching the wallet clears the transactions")
    mv.tile("Investments").get_by_role("cell", name="Verify ETF").click()
    mv.tile("Transactions").get_by_text("ETF Bought").wait_for()

    # refused: more units than are held
    add_transaction(mv, "sell", "5000", units="11")
    mv.modal().get_by_role("button", name="Submit").click()
    mv.modal().get_by_text("Cannot sell more units than currently owned").wait_for()
    mv.shot("sale-refused")
    mv.modal().get_by_role("button", name="Close").click()
    mv.check(len(mv.api("GET", f"api/investments/transactions/{etf}")) == 1, "the refused sale stored nothing")

    # refused: dated before the latest event of the stream (the seeded purchase is two months back)
    add_transaction(mv, "price_update", price="120")
    mv.modal().locator("#occuredAt").fill((dt.date.today() - dt.timedelta(days=150)).isoformat())
    mv.modal().get_by_role("button", name="Submit").click()
    mv.modal().get_by_text("An event cannot be dated before it.").wait_for()
    mv.shot("date-refused")
    mv.modal().get_by_role("button", name="Close").click()
    mv.check(len(mv.api("GET", f"api/investments/transactions/{etf}")) == 1, "the event dated before the latest one stored nothing")

    add_transaction(mv, "price_update", price="120")
    mv.modal().get_by_text("Resulting value:").wait_for()
    mv.check("1200,00 zł" in mv.modal().inner_text().replace("\xa0", " "), "the form shows the resulting value of 10 units")
    mv.shot("price-update-form")
    with mv.page.expect_response(lambda r: r.url.endswith("/api/investments/events") and r.request.method == "POST") as posted:
        mv.modal().get_by_role("button", name="Submit").click()
    mv.check(posted.value.status == 201, f"POST /api/investments/events -> {posted.value.status}")

    # the page reloads at once, before the views are rebuilt: wait, then open it again
    mv.wait_for(lambda: wallet_value() == value_before + 200, "views to include the price")
    open_etf(mv)
    mv.tile("Transactions").get_by_text("ETF Priced").wait_for()
    mv.shot("after-price-update")
    text = stat("Total Investments")
    total = f"{before + 200:.2f}".replace(".", ",")
    mv.check(f"{total} zł" in text, f"Total Investments shows {total} zł")
    wallet_twr = stat("Time-weighted return")
    mv.check("13,33%" in wallet_twr, f"the wallet's time-weighted return shows 13,33%: {wallet_twr!r}")
    mv.check("1700,00 zł" in stat("Current value"), "the wallet's current value shows 1700,00 zł")
    open_wallet(mv, "All wallets")
    mv.shot("all-wallets-after")
    etf_row = row("Asset types", "Etf")
    mv.check(etf_row[-4:] == ["1000,00 zł", "1200,00 zł", "200,00 zł", "20%"], f"Asset types, Etf row: {etf_row}")
    wallet_row = row("Wallets", "Verify Wallet")
    mv.check(wallet_row[-4:-1] == ["1500,00 zł", "1700,00 zł", "200,00 zł"], f"Wallets, Verify Wallet row: {wallet_row}")
    twr = stat("Time-weighted return (all time)")
    mv.check("13,33%" in twr, f"Time-weighted return (all time) shows 13,33%: {twr!r}")
    rows = mv.sql(f"select type, data->>'balance', data->>'pricePerUnit' from events where stream_id = '{etf}' order by version")
    mv.check("ETFPriced" in rows and "(2 rows)" in rows, "ETFPriced stored as the second event")
