"""Run with Python Playwright against a running app: python tests/calculator-supplies.browser.py BASE_URL"""
import json
import os
import re
import sys
from urllib.parse import parse_qs, urljoin, urlsplit

from playwright.sync_api import sync_playwright


def amount(text):
    return int(re.sub(r"\D", "", text))


def exercise(page, base, locale, choice):
    english = locale == "en"
    page.goto(urljoin(base, "/en/prices" if english else "/priser"))
    calc = page.locator("#price-calculator" if english else "#pris-kalkylator")
    labels = ("Size sqm", "Rooms", "Bathrooms") if english else ("Storlek kvm", "Antal rum", "Antal badrum")
    for label, value in zip(labels, ("75", "3", "1")):
        calc.get_by_label(label, exact=True).fill(value)
    calc.locator(f'input[value="{choice}"]').check()
    cta = calc.locator('a[href*="estimate=1"]')
    href = cta.get_attribute("href")
    url = urlsplit(href)
    assert url.path == ("/en/boka-utan-konto" if english else "/boka-utan-konto")
    query = parse_qs(url.query)
    assert query["estimate"] == ["1"] and query["supplies"] == [choice]
    calc_total = amount(calc.locator("p.display.text-gold").inner_text())
    destination = urljoin(page.url, href)
    cta.click()
    page.wait_for_url(destination)
    form = page.locator("form").filter(has=page.locator("#booking-address"))
    notice = "Your estimate details have been added." if english else "Din prisindikation har fyllts i."
    form.get_by_text(notice, exact=False).last.wait_for()
    # Include the legacy delayed second import when running against an affected build.
    page.wait_for_timeout(1000)
    selected = form.locator('input[type="radio"]:checked').evaluate_all("(els) => els.map(e => e.value)")
    summary = page.locator("aside p").filter(has_text=re.compile(r"^(After|Efter) RUT:"))
    total = amount(summary.inner_text()) if summary.count() else None
    print(json.dumps(dict(locale=locale, choice=choice, href=href, landing=page.url,
                          selected=selected, calculator=calc_total, booking=total)), flush=True)
    assert selected == [choice], f"expected {choice}, found {selected}"
    assert total == calc_total, f"booking {total}, calculator {calc_total}"
    service = form.get_by_label(re.compile("^Service|^Tjänst")).first
    service.select_option(label="Deep cleaning" if english else "Storstädning")
    assert form.locator('input[type="radio"]').count() == 0
    service.select_option(label="Home cleaning" if english else "Hemstädning")
    assert form.locator('input[type="radio"]').count() == 2
    assert form.locator('input[type="radio"]:checked').count() == 0
    return total


if __name__ == "__main__":
    errors = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        for locale in ("sv", "en"):
            totals = []
            for choice in ("customer", "iboren"):
                page = browser.new_page()
                try:
                    totals.append(exercise(page, sys.argv[1], locale, choice))
                except Exception as error:
                    errors.append((locale, choice, repr(error)))
                finally:
                    page.close()
            if len(totals) == 2:
                assert totals[1] - totals[0] == 199
    if errors:
        sys.exit(str(errors))
