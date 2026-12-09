import requests
import time

t0 = time.time()
r = requests.get("https://voteraction.thefreelance.in/login")
t1 = time.time()
print(f"Login page latency: {(t1 - t0)*1000:.1f}ms, Status: {r.status_code}")

t0 = time.time()
r = requests.get("https://voteraction.thefreelance.in/sw.js")
t1 = time.time()
print(f"Service Worker latency: {(t1 - t0)*1000:.1f}ms, Status: {r.status_code}")
