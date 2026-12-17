# ============================================================
#  ÖZ SAYTININ bot qorumasını yoxlamaq üçün test skripti (Python)
# ============================================================
import requests
from playwright.sync_api import sync_playwright

# ------------------------------------------------------------
# 1) AYARLAR: bunları özün dəyişəcəksən
# ------------------------------------------------------------
TARGET_URL = "https://example-saytim.az/test-sehife"   # <-- ÖZ SAYTININ URL-i

# Proxy yoxdursa None saxla. Varsa: "http://PROXY_USER:PROXY_PASS@111.222.333.444:8080"
PROXY_URL = None

FAKE_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)

FAKE_HEADERS = {
    "User-Agent": FAKE_UA,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "az-AZ,az;q=0.9,en;q=0.8",
    "Referer": "https://www.google.com/",
}

TEST_COOKIE = {"session_id": "SAXTA_SESSION_12345"}   # <-- SAXTA


def netice(ad, status, metn):
    vaziyyet = "KEÇDİ ✅" if status == 200 else "BLOKLANDI ❌"
    print(f"[{ad}] status={status} → {vaziyyet}")
    print("   cavabın ilk 100 simvolu:", metn[:100].replace("\n", " "))
    print()


# TEST 1: Sadə bot (UA = "python-requests/...")
def test_sade():
    r = requests.get(TARGET_URL, timeout=15)
    netice("1. Sadə bot", r.status_code, r.text)


# TEST 2: UA saxtalaşdırma
def test_ua_spoof():
    r = requests.get(TARGET_URL, headers=FAKE_HEADERS,
                     cookies=TEST_COOKIE, timeout=15)
    netice("2. UA saxta", r.status_code, r.text)


# TEST 3: Proxy + saxta UA
def test_proxy():
    if not PROXY_URL:
        print("[3. Proxy] PROXY_URL boşdur, keçildi\n")
        return
    proxies = {"http": PROXY_URL, "https": PROXY_URL}
    r = requests.get(TARGET_URL, headers=FAKE_HEADERS,
                     proxies=proxies, timeout=20)
    netice("3. Proxy", r.status_code, r.text)


# TEST 4: Headless brauzer
def test_headless():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)   # False → brauzeri görərsən
        context = browser.new_context(
            user_agent=FAKE_UA,
            locale="az-AZ",
            viewport={"width": 1366, "height": 768},
        )
        page = context.new_page()
        resp = page.goto(TARGET_URL, timeout=30000)
        page.wait_for_timeout(3000)

        webdriver = page.evaluate("() => navigator.webdriver")
        print("   navigator.webdriver =", webdriver, "(True → asan tanınır)")

        page.screenshot(path="headless_netice.png", full_page=True)
        netice("4. Headless", resp.status if resp else 0, page.content())
        browser.close()


if __name__ == "__main__":
    for test in (test_sade, test_ua_spoof, test_proxy, test_headless):
        try:
            test()
        except Exception as e:
            print(f"[{test.__name__}] XƏTA: {e}\n")
